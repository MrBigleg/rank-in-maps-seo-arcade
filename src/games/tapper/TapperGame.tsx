import React, { useCallback, useEffect, useRef, useState } from "react";
import { CANVAS_H, CANVAS_W } from "../../shared/palette";
import { soundEngine } from "../../shared/sound";
import {
  qualifiesForLeaderboard,
  submitLeaderboardScore,
  type ConvexLeaderboardEntry,
} from "../../lib/convexLeaderboard";
import {
  createInitialTapperState,
  getTapperSnapshot,
  returnTapperToTitle,
  slideReviewMug,
  startTapperGame,
  stepTapper,
  teleportGabriel,
  type HeldInput,
} from "./engine";
import { renderTapperFrame } from "./renderer";
import type { TapperGameState, TapperSnapshot } from "./types";

interface TapperGameProps {
  highScores: ConvexLeaderboardEntry[];
  scanlinesOn: boolean;
  onScoreSubmitted: () => void;
  onBackToHub: () => void;
  onDeckStateChange?: (controls: {
    phase: string;
    onPrimaryAction: () => void;
    onTitleAction: () => void;
  }) => void;
}

export const TapperGame: React.FC<TapperGameProps> = ({
  highScores,
  scanlinesOn,
  onScoreSubmitted,
  onBackToHub,
  onDeckStateChange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const gameStateRef = useRef<TapperGameState>(createInitialTapperState());
  const heldInputRef = useRef<HeldInput>({ left: false, right: false });
  const highScoresRef = useRef<ConvexLeaderboardEntry[]>(highScores);
  highScoresRef.current = highScores;

  const [snapshot, setSnapshot] = useState<TapperSnapshot>(() =>
    getTapperSnapshot(gameStateRef.current)
  );
  const [showInitialsModal, setShowInitialsModal] = useState(false);
  const [initials, setInitials] = useState("GAB");
  const scorePromptedRef = useRef(false);

  const syncSnapshot = useCallback(() => {
    const snap = getTapperSnapshot(gameStateRef.current);
    setSnapshot(snap);
    if (
      snap.phase === "gameOver" &&
      !scorePromptedRef.current &&
      qualifiesForLeaderboard("tapper", snap.score, 5)
    ) {
      scorePromptedRef.current = true;
      setShowInitialsModal(true);
      soundEngine.playHighScore();
    }
  }, []);

  const handleStart = useCallback(() => {
    soundEngine.unlock();
    setShowInitialsModal(false);
    scorePromptedRef.current = false;
    heldInputRef.current = { left: false, right: false };
    startTapperGame(gameStateRef.current);
    syncSnapshot();
  }, [syncSnapshot]);

  const handleTitle = useCallback(() => {
    setShowInitialsModal(false);
    scorePromptedRef.current = false;
    heldInputRef.current = { left: false, right: false };
    returnTapperToTitle(gameStateRef.current);
    syncSnapshot();
  }, [syncSnapshot]);

  useEffect(() => {
    onDeckStateChange?.({
      phase: snapshot.phase,
      onPrimaryAction: handleStart,
      onTitleAction: handleTitle,
    });
  }, [snapshot.phase, handleStart, handleTitle, onDeckStateChange]);

  const handleSaveInitials = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitLeaderboardScore({
      agentTag: initials.trim() || "GAB",
      gameId: "tapper",
      score: gameStateRef.current.score,
      wave: gameStateRef.current.wave,
    });
    setShowInitialsModal(false);
    soundEngine.playCollectGoldPin();
    onScoreSubmitted();
  };

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let uiAccum = 0;

    const frame = (now: number) => {
      rafId = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const prevPhase = gameStateRef.current.phase;
      stepTapper(gameStateRef.current, dt, heldInputRef.current);

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext("2d");
        if (ctx) {
          renderTapperFrame(ctx, gameStateRef.current, highScoresRef.current);
        }
      }

      uiAccum += dt;
      if (uiAccum >= 0.12 || gameStateRef.current.phase !== prevPhase) {
        uiAccum = 0;
        syncSnapshot();
      }
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      soundEngine.setBgmActive(false);
    };
  }, [syncSnapshot]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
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
          handleStart();
        } else if (key === "Escape" && !e.repeat) {
          onBackToHub();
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
          handleTitle();
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const lower = e.key.toLowerCase();
      if (e.key === "ArrowLeft" || lower === "a") heldInputRef.current.left = false;
      if (e.key === "ArrowRight" || lower === "d") heldInputRef.current.right = false;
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
  }, [handleStart, handleTitle, onBackToHub, showInitialsModal]);

  return (
    <>
      <div className="crt-bezel">
        <div
          className="crt-viewport"
          onClick={() => {
            soundEngine.unlock();
            if (
              (gameStateRef.current.phase === "title" ||
                gameStateRef.current.phase === "gameOver") &&
              !showInitialsModal
            ) {
              handleStart();
            }
          }}
        >
          <canvas
            ref={canvasRef}
            width={CANVAS_W}
            height={CANVAS_H}
            className="crt-canvas"
            aria-label="Rank-in-Maps Tapper Gameplay Screen"
          />
          {scanlinesOn && <div className="crt-scanlines" aria-hidden="true" />}

          {showInitialsModal && (
            <div className="initials-modal" onClick={(e) => e.stopPropagation()}>
              <div className="initials-card">
                <div className="initials-title">NEW TAPPER HIGH SCORE!</div>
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

      {/* Touch Controls for Tapper */}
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
              handleStart();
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
    </>
  );
};
