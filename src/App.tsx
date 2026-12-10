import React, { useCallback, useEffect, useRef, useState } from "react";
import "./styles/arcade.css";
import {
  CANVAS_H,
  CANVAS_W,
  type GameSnapshot,
  type HighScoreEntry,
  type TapperGameState,
} from "./game/types";
import {
  createInitialGameState,
  getSnapshot,
  returnToTitle,
  slideReviewMug,
  startNewGame,
  stepGame,
  teleportGabriel,
  type HeldInput,
} from "./game/engine";
import { renderTapperFrame } from "./game/renderer";
import {
  loadHighScores,
  qualifiesForHighScore,
  recordHighScore,
} from "./game/highScores";
import { soundEngine } from "./game/sound";

export const App: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const gameStateRef = useRef<TapperGameState>(createInitialGameState());
  const heldInputRef = useRef<HeldInput>({ left: false, right: false });

  const [highScores, setHighScores] = useState<HighScoreEntry[]>(() =>
    loadHighScores()
  );
  const highScoresRef = useRef<HighScoreEntry[]>(highScores);
  highScoresRef.current = highScores;

  const [snapshot, setSnapshot] = useState<GameSnapshot>(() =>
    getSnapshot(
      gameStateRef.current,
      highScores[0]?.score ?? 0,
      highScores[highScores.length - 1]?.score ?? 0
    )
  );

  const [muted, setMuted] = useState<boolean>(() => soundEngine.isMuted());
  const [bgmOn, setBgmOn] = useState<boolean>(() => soundEngine.isBgmEnabled());
  const [scanlinesOn, setScanlinesOn] = useState<boolean>(true);

  const [showInitialsModal, setShowInitialsModal] = useState<boolean>(false);
  const [initials, setInitials] = useState<string>("GAB");
  const scoreRecordedForRunRef = useRef<boolean>(false);

  const syncSnapshot = useCallback(() => {
    const scores = highScoresRef.current;
    const top = scores[0]?.score ?? 0;
    const lowest = scores[scores.length - 1]?.score ?? 0;
    const snap = getSnapshot(gameStateRef.current, top, lowest);
    setSnapshot(snap);

    if (
      snap.phase === "gameOver" &&
      !scoreRecordedForRunRef.current &&
      qualifiesForHighScore(snap.score, scores)
    ) {
      scoreRecordedForRunRef.current = true;
      setShowInitialsModal(true);
      soundEngine.playHighScore();
    }
  }, []);

  const handleStartGame = useCallback(() => {
    soundEngine.unlock();
    setShowInitialsModal(false);
    scoreRecordedForRunRef.current = false;
    heldInputRef.current = { left: false, right: false };
    startNewGame(gameStateRef.current);
    syncSnapshot();
  }, [syncSnapshot]);

  const handleBackToTitle = useCallback(() => {
    setShowInitialsModal(false);
    scoreRecordedForRunRef.current = false;
    heldInputRef.current = { left: false, right: false };
    returnToTitle(gameStateRef.current);
    syncSnapshot();
  }, [syncSnapshot]);

  const handleSaveInitials = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const updated = recordHighScore(
        initials.trim() || "GAB",
        gameStateRef.current.score,
        gameStateRef.current.wave
      );
      setHighScores(updated);
      highScoresRef.current = updated;
      setShowInitialsModal(false);
      soundEngine.playCollectGoldPin();
      syncSnapshot();
    },
    [initials, syncSnapshot]
  );

  const handleToggleMute = useCallback(() => {
    setMuted(soundEngine.toggleMute());
  }, []);

  const handleToggleBgm = useCallback(() => {
    setBgmOn(soundEngine.toggleBgm());
  }, []);

  // Main 60fps animation loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let uiSyncAccum = 0;

    const frame = (now: number) => {
      rafId = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const prevPhase = gameStateRef.current.phase;
      stepGame(gameStateRef.current, dt, heldInputRef.current);

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext("2d");
        if (ctx) {
          renderTapperFrame(ctx, gameStateRef.current, highScoresRef.current);
        }
      }

      uiSyncAccum += dt;
      if (uiSyncAccum >= 0.12 || gameStateRef.current.phase !== prevPhase) {
        uiSyncAccum = 0;
        syncSnapshot();
      }
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      soundEngine.setBgmActive(false);
    };
  }, [syncSnapshot]);

  // Arcade Keyboard Controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // Don't hijack typing while entering high-score initials
      if (showInitialsModal) return;

      const key = e.key;
      const lower = key.toLowerCase();
      const phase = gameStateRef.current.phase;

      if (
        key === "ArrowUp" ||
        key === "ArrowDown" ||
        key === "ArrowLeft" ||
        key === "ArrowRight" ||
        key === " "
      ) {
        e.preventDefault();
      }

      soundEngine.unlock();

      if (phase === "title" || phase === "gameOver") {
        if ((key === " " || key === "Enter") && !e.repeat) {
          handleStartGame();
        }
        return;
      }

      if (phase === "playing") {
        if ((key === "ArrowUp" || lower === "w") && !e.repeat) {
          teleportGabriel(gameStateRef.current, -1);
          return;
        }
        if ((key === "ArrowDown" || lower === "s") && !e.repeat) {
          teleportGabriel(gameStateRef.current, 1);
          return;
        }
        if (key === "ArrowLeft" || lower === "a") {
          heldInputRef.current.left = true;
          return;
        }
        if (key === "ArrowRight" || lower === "d") {
          heldInputRef.current.right = true;
          return;
        }
        if ((key === " " || lower === "z") && !e.repeat) {
          slideReviewMug(gameStateRef.current);
          return;
        }
        if (key === "Escape" && !e.repeat) {
          handleBackToTitle();
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const lower = e.key.toLowerCase();
      if (e.key === "ArrowLeft" || lower === "a") {
        heldInputRef.current.left = false;
      }
      if (e.key === "ArrowRight" || lower === "d") {
        heldInputRef.current.right = false;
      }
    };

    const onBlur = () => {
      heldInputRef.current = { left: false, right: false };
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [handleStartGame, handleBackToTitle, showInitialsModal]);

  const handleCanvasClick = () => {
    soundEngine.unlock();
    const phase = gameStateRef.current.phase;
    if ((phase === "title" || phase === "gameOver") && !showInitialsModal) {
      handleStartGame();
    }
  };

  return (
    <main className="arcade-room">
      <section className="arcade-cabinet" aria-label="Rank-in-Maps 1983 Arcade Cabinet">
        {/* Illuminated 1983 Marquee */}
        <header className="cabinet-marquee">
          <div className="marquee-brand">
            <h1 className="marquee-title">RANK-IN-MAPS.COM</h1>
            <p className="marquee-sub">
              AGENT GABRIEL • 5-STAR REVIEW TAPPER (1983)
            </p>
          </div>
          <div className="marquee-stars" aria-label="Five Stars">
            <span>★</span>
            <span>★</span>
            <span>★</span>
            <span>★</span>
            <span>★</span>
          </div>
        </header>

        {/* High-Score Table at the Top */}
        <section className="highscore-strip" aria-label="High Score Table">
          <div className="highscore-heading">
            HIGH
            <br />
            SCORES
          </div>
          <ol className="highscore-list">
            {highScores.slice(0, 5).map((entry, idx) => (
              <li
                key={`${entry.initials}-${entry.score}-${idx}`}
                className={`highscore-item ${idx === 0 ? "top-rank" : ""}`}
              >
                <span className="hs-rank-name">
                  <span>#{idx + 1}</span>
                  <span>{entry.initials}</span>
                </span>
                <span className="hs-score">
                  {String(entry.score).padStart(6, "0")}
                </span>
              </li>
            ))}
          </ol>
        </section>

        {/* CRT Arcade Monitor */}
        <div className="crt-bezel">
          <div className="crt-viewport" onClick={handleCanvasClick}>
            <canvas
              ref={canvasRef}
              width={CANVAS_W}
              height={CANVAS_H}
              className="crt-canvas"
              aria-label="Rank-in-Maps Tapper Gameplay Screen"
            />
            {scanlinesOn && <div className="crt-scanlines" aria-hidden="true" />}

            {/* New High Score Initials Modal */}
            {showInitialsModal && (
              <div
                className="initials-modal"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="initials-card">
                  <div className="initials-title">NEW HIGH SCORE!</div>
                  <div className="initials-sub">
                    SCORE {String(snapshot.score).padStart(6, "0")} • SHIFT{" "}
                    {snapshot.wave}
                    <br />
                    ENTER YOUR 3-LETTER AGENT TAG
                  </div>
                  <form className="initials-form" onSubmit={handleSaveInitials}>
                    <input
                      type="text"
                      maxLength={3}
                      value={initials}
                      autoFocus
                      aria-label="3-letter arcade initials"
                      onChange={(e) =>
                        setInitials(
                          e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "")
                        )
                      }
                      className="initials-input"
                    />
                    <button type="submit" className="arcade-btn gold">
                      SAVE
                    </button>
                  </form>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Touch Arcade Controls (Shown on Mobile / Touchscreens) */}
        <div className="touch-deck">
          <div className="touch-dpad">
            <div />
            <button
              type="button"
              className="touch-key"
              aria-label="Teleport Up Lane"
              onPointerDown={() => {
                soundEngine.unlock();
                teleportGabriel(gameStateRef.current, -1);
              }}
            >
              ▲
            </button>
            <div />
            <button
              type="button"
              className="touch-key"
              aria-label="Run Left for Gold Pin"
              onPointerDown={() => {
                heldInputRef.current.left = true;
              }}
              onPointerUp={() => {
                heldInputRef.current.left = false;
              }}
              onPointerLeave={() => {
                heldInputRef.current.left = false;
              }}
            >
              ◀
            </button>
            <button
              type="button"
              className="touch-key"
              aria-label="Teleport Down Lane"
              onPointerDown={() => {
                soundEngine.unlock();
                teleportGabriel(gameStateRef.current, 1);
              }}
            >
              ▼
            </button>
            <button
              type="button"
              className="touch-key"
              aria-label="Run Right to Tap"
              onPointerDown={() => {
                heldInputRef.current.right = true;
              }}
              onPointerUp={() => {
                heldInputRef.current.right = false;
              }}
              onPointerLeave={() => {
                heldInputRef.current.right = false;
              }}
            >
              ▶
            </button>
          </div>
          <button
            type="button"
            className="touch-serve-btn"
            onPointerDown={() => {
              soundEngine.unlock();
              if (
                gameStateRef.current.phase === "title" ||
                gameStateRef.current.phase === "gameOver"
              ) {
                handleStartGame();
              } else {
                slideReviewMug(gameStateRef.current);
              }
            }}
          >
            {snapshot.phase === "title" || snapshot.phase === "gameOver"
              ? "START\nGAME"
              : "SLIDE\n5★ MUG"}
          </button>
        </div>

        {/* Control Deck Footer */}
        <footer className="cabinet-deck">
          <div className="deck-controls-legend">
            <span className="key-badge">
              <span className="key-cap">↑ ↓</span> LANES
            </span>
            <span className="key-badge">
              <span className="key-cap">← →</span> GRAB PINS
            </span>
            <span className="key-badge">
              <span className="key-cap">SPACE</span> SLIDE 5★ MUG
            </span>
          </div>

          <div className="deck-actions">
            {snapshot.phase === "title" || snapshot.phase === "gameOver" ? (
              <button
                type="button"
                className="arcade-btn gold"
                onClick={handleStartGame}
              >
                {snapshot.phase === "gameOver" ? "PLAY AGAIN" : "INSERT COIN"}
              </button>
            ) : (
              <button
                type="button"
                className="arcade-btn"
                onClick={handleBackToTitle}
              >
                TITLE
              </button>
            )}

            <button
              type="button"
              className={`arcade-btn ${!muted ? "active" : ""}`}
              onClick={handleToggleMute}
            >
              {muted ? "SFX: OFF" : "SFX: ON"}
            </button>
            <button
              type="button"
              className={`arcade-btn ${bgmOn && !muted ? "active" : ""}`}
              onClick={handleToggleBgm}
            >
              {bgmOn ? "BGM: ON" : "BGM: OFF"}
            </button>
            <button
              type="button"
              className={`arcade-btn ${scanlinesOn ? "active" : ""}`}
              onClick={() => setScanlinesOn((v) => !v)}
            >
              {scanlinesOn ? "CRT: ON" : "CRT: OFF"}
            </button>
          </div>
        </footer>
      </section>
    </main>
  );
};

export default App;
