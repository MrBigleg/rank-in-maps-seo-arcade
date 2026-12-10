import React, { useCallback, useEffect, useRef, useState } from "react";
import { CANVAS_H, CANVAS_W } from "../../shared/palette";
import { soundEngine } from "../../shared/sound";
import { fetchStreetRoute, type StreetRouteData } from "../../lib/mapsClient";
import {
  qualifiesForLeaderboard,
  submitLeaderboardScore,
  type ConvexLeaderboardEntry,
} from "../../lib/convexLeaderboard";
import {
  createInitialPaperboyState,
  getPaperboySnapshot,
  returnPaperboyToTitle,
  startPaperboyGame,
  stepPaperboy,
  throwCitation,
  updatePaperboyRoute,
  type PaperboyHeldInput,
} from "./engine";
import { renderPaperboyFrame } from "./renderer";
import type { PaperboyGameState, PaperboySnapshot } from "./types";

interface PaperboyGameProps {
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

const DEFAULT_ROUTE: StreetRouteData = {
  city: "Austin, TX",
  streetName: "CONGRESS AVE",
  lat: 30.2672,
  lng: -97.7431,
  source: "arcade-fallback",
  cachedAt: 0,
  stops: [
    { id: "init-1", name: "AUSTIN ROASTERS", streetNumber: "104", address: "104 CONGRESS AVE", category: "Coffee", verified: true, rating: 4.9 },
    { id: "init-2", name: "AUSTIN DENTAL", streetNumber: "126", address: "126 CONGRESS AVE", category: "Dentist", verified: true, rating: 4.8 },
    { id: "init-3", name: "AUSTIN TACOS", streetNumber: "148", address: "148 CONGRESS AVE", category: "Restaurant", verified: true, rating: 4.7 },
    { id: "init-4", name: "DUP SPAM SHOP", streetNumber: "170", address: "170 CONGRESS AVE", category: "Unverified", verified: false, rating: 2.1 },
    { id: "init-5", name: "AUSTIN PLUMBING", streetNumber: "192", address: "192 CONGRESS AVE", category: "Plumber", verified: true, rating: 4.9 },
    { id: "init-6", name: "AUSTIN BAKERY", streetNumber: "214", address: "214 CONGRESS AVE", category: "Bakery", verified: true, rating: 4.8 },
    { id: "init-7", name: "AUSTIN AUTO", streetNumber: "236", address: "236 CONGRESS AVE", category: "Auto", verified: true, rating: 4.6 },
    { id: "init-8", name: "FAKE LISTING CO", streetNumber: "258", address: "258 CONGRESS AVE", category: "Unverified", verified: false, rating: 1.9 },
    { id: "init-9", name: "AUSTIN BARBERS", streetNumber: "280", address: "280 CONGRESS AVE", category: "Barber", verified: true, rating: 4.9 },
    { id: "init-10", name: "AUSTIN VET CARE", streetNumber: "302", address: "302 CONGRESS AVE", category: "Vet", verified: true, rating: 4.8 },
  ],
};

export const PaperboyGame: React.FC<PaperboyGameProps> = ({
  highScores,
  scanlinesOn,
  onScoreSubmitted,
  onBackToHub,
  onDeckStateChange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const gameStateRef = useRef<PaperboyGameState>(
    createInitialPaperboyState(DEFAULT_ROUTE)
  );
  const heldInputRef = useRef<PaperboyHeldInput>({
    left: false,
    right: false,
    up: false,
    down: false,
  });
  const highScoresRef = useRef<ConvexLeaderboardEntry[]>(highScores);
  highScoresRef.current = highScores;

  const [cityInput, setCityInput] = useState("Austin, TX");
  const [loadingRoute, setLoadingRoute] = useState(false);
  const [snapshot, setSnapshot] = useState<PaperboySnapshot>(() =>
    getPaperboySnapshot(gameStateRef.current)
  );
  const [showInitialsModal, setShowInitialsModal] = useState(false);
  const [initials, setInitials] = useState("GAB");
  const scorePromptedRef = useRef(false);

  const syncSnapshot = useCallback(() => {
    const snap = getPaperboySnapshot(gameStateRef.current);
    setSnapshot(snap);
    if (
      snap.phase === "gameOver" &&
      !scorePromptedRef.current &&
      qualifiesForLeaderboard("paperboy", snap.score, 5)
    ) {
      scorePromptedRef.current = true;
      setShowInitialsModal(true);
      soundEngine.playHighScore();
    }
  }, []);

  const loadCityRoute = useCallback(
    async (city: string) => {
      setLoadingRoute(true);
      try {
        const route = await fetchStreetRoute(city);
        updatePaperboyRoute(gameStateRef.current, route);
        syncSnapshot();
      } finally {
        setLoadingRoute(false);
      }
    },
    [syncSnapshot]
  );

  // Fetch initial route from server-side /api/maps/street-route on mount
  useEffect(() => {
    void loadCityRoute("Austin, TX");
  }, [loadCityRoute]);

  const handleStart = useCallback(() => {
    soundEngine.unlock();
    setShowInitialsModal(false);
    scorePromptedRef.current = false;
    heldInputRef.current = { left: false, right: false, up: false, down: false };
    startPaperboyGame(gameStateRef.current);
    syncSnapshot();
  }, [syncSnapshot]);

  const handleTitle = useCallback(() => {
    setShowInitialsModal(false);
    scorePromptedRef.current = false;
    heldInputRef.current = { left: false, right: false, up: false, down: false };
    returnPaperboyToTitle(gameStateRef.current);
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
      gameId: "paperboy",
      score: gameStateRef.current.score,
      wave: gameStateRef.current.day,
    });
    setShowInitialsModal(false);
    soundEngine.playCollectGoldPin();
    onScoreSubmitted();
  };

  const handleRouteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    soundEngine.playHubSelect();
    void loadCityRoute(cityInput);
  };

  // Main 60fps loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let uiAccum = 0;

    const frame = (now: number) => {
      rafId = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const prevPhase = gameStateRef.current.phase;
      stepPaperboy(gameStateRef.current, dt, heldInputRef.current);

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext("2d");
        if (ctx) {
          renderPaperboyFrame(ctx, gameStateRef.current, highScoresRef.current);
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

  // Keyboard Controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showInitialsModal) return;
      const activeTag = document.activeElement?.tagName;
      if (activeTag === "INPUT" || activeTag === "TEXTAREA") return;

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
        if (key === "ArrowLeft" || lower === "a") heldInputRef.current.left = true;
        if (key === "ArrowRight" || lower === "d") heldInputRef.current.right = true;
        if (key === "ArrowUp" || lower === "w") heldInputRef.current.up = true;
        if (key === "ArrowDown" || lower === "s") heldInputRef.current.down = true;
        if ((key === " " || lower === "z") && !e.repeat) {
          throwCitation(gameStateRef.current);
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
      if (e.key === "ArrowUp" || lower === "w") heldInputRef.current.up = false;
      if (e.key === "ArrowDown" || lower === "s") heldInputRef.current.down = false;
    };

    const onBlur = () => {
      heldInputRef.current = { left: false, right: false, up: false, down: false };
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
      {/* Live Local Street Selector Strip (Powered by /api/maps/street-route) */}
      {(snapshot.phase === "title" || snapshot.phase === "gameOver") && (
        <form className="maps-route-bar" onSubmit={handleRouteSubmit}>
          <span
            className={`maps-status-pill ${
              snapshot.source === "google-maps" ? "live" : "sim"
            }`}
          >
            {snapshot.source === "google-maps" ? "MAPS LIVE" : "SIM ROUTE"}
          </span>
          <input
            type="text"
            value={cityInput}
            onChange={(e) => setCityInput(e.target.value)}
            placeholder="Enter city (e.g. Denver, CO)"
            aria-label="Target city for Paperboy street route"
            className="maps-city-input"
            maxLength={60}
          />
          <button
            type="submit"
            className="arcade-btn"
            disabled={loadingRoute}
          >
            {loadingRoute ? "LOADING..." : "LOAD STREET"}
          </button>
        </form>
      )}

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
            aria-label="Rank-in-Maps Paperboy Maps Edition Gameplay Screen"
          />
          {scanlinesOn && <div className="crt-scanlines" aria-hidden="true" />}

          {showInitialsModal && (
            <div className="initials-modal" onClick={(e) => e.stopPropagation()}>
              <div className="initials-card">
                <div className="initials-title">NEW PAPERBOY HIGH SCORE!</div>
                <div className="initials-sub">
                  SCORE {String(snapshot.score).padStart(6, "0")} • DAY{" "}
                  {snapshot.day}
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

      {/* Touch Controls for Paperboy */}
      <div className="touch-deck">
        <div className="touch-dpad">
          <div />
          <button
            type="button"
            className="touch-key"
            aria-label="Pedal Faster"
            onPointerDown={() => {
              heldInputRef.current.up = true;
            }}
            onPointerUp={() => {
              heldInputRef.current.up = false;
            }}
            onPointerLeave={() => {
              heldInputRef.current.up = false;
            }}
          >
            ▲
          </button>
          <div />
          <button
            type="button"
            className="touch-key"
            aria-label="Steer Left"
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
            aria-label="Brake"
            onPointerDown={() => {
              heldInputRef.current.down = true;
            }}
            onPointerUp={() => {
              heldInputRef.current.down = false;
            }}
            onPointerLeave={() => {
              heldInputRef.current.down = false;
            }}
          >
            ▼
          </button>
          <button
            type="button"
            className="touch-key"
            aria-label="Steer Right"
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
              throwCitation(gameStateRef.current);
            }
          }}
        >
          {snapshot.phase === "title" || snapshot.phase === "gameOver"
            ? "START\nRIDE"
            : "TOSS\nNAP"}
        </button>
      </div>
    </>
  );
};
