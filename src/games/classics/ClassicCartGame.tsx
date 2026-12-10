import React, { useCallback, useEffect, useRef, useState } from "react";
import { createCartRunner as rawCreateCartRunner, H as RT_H, W as RT_W } from "../../../engine/runtime.js";
import { getGameMeta } from "../catalog";
import { soundEngine } from "../../shared/sound";
import {
  qualifiesForLeaderboard,
  submitLeaderboardScore,
  type ConvexLeaderboardEntry,
} from "../../lib/convexLeaderboard";
import type {
  CartRunner,
  CartRunnerCallbacks,
  ClassicCartDefinition,
} from "./types";

const createTypedCartRunner = rawCreateCartRunner as unknown as (
  opts?: CartRunnerCallbacks
) => CartRunner;

interface ClassicCartGameProps {
  cart: ClassicCartDefinition;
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

interface RawPadInput {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  a: boolean;
  b: boolean;
  start: boolean;
}

const EMPTY_PAD: RawPadInput = {
  left: false,
  right: false,
  up: false,
  down: false,
  a: false,
  b: false,
  start: false,
};

export const ClassicCartGame: React.FC<ClassicCartGameProps> = ({
  cart,
  highScores,
  scanlinesOn,
  onScoreSubmitted,
  onBackToHub,
  onDeckStateChange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const runnerRef = useRef<CartRunner | null>(null);
  const padRef = useRef<RawPadInput>({ ...EMPTY_PAD });
  const scorePromptedRef = useRef(false);

  const [phase, setPhase] = useState<"title" | "playing" | "gameOver">("title");
  const [finalScore, setFinalScore] = useState(0);
  const [finalWave, setFinalWave] = useState(1);
  const [showInitialsModal, setShowInitialsModal] = useState(false);
  const [initials, setInitials] = useState("GAB");

  const meta = getGameMeta(cart.gameId);
  const topBest = highScores[0]?.score ?? 0;

  const handleStart = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playCoinStart();
    setShowInitialsModal(false);
    scorePromptedRef.current = false;
    padRef.current = { ...EMPTY_PAD };
    runnerRef.current?.startRound();
    setPhase("playing");
    soundEngine.setBgmActive(true, "classic");
  }, []);

  const handleTitle = useCallback(() => {
    setShowInitialsModal(false);
    scorePromptedRef.current = false;
    padRef.current = { ...EMPTY_PAD };
    runnerRef.current?.reset();
    setPhase("title");
    soundEngine.setBgmActive(false);
  }, []);

  useEffect(() => {
    onDeckStateChange?.({
      phase,
      onPrimaryAction: handleStart,
      onTitleAction: handleTitle,
    });
  }, [phase, handleStart, handleTitle, onDeckStateChange]);

  const handleSaveInitials = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitLeaderboardScore({
      agentTag: initials.trim() || "GAB",
      gameId: cart.gameId,
      score: finalScore,
      wave: finalWave,
    });
    setShowInitialsModal(false);
    soundEngine.playCollectGoldPin();
    onScoreSubmitted();
  };

  // Mount and run the original 320x200 indexed-framebuffer engine at a locked 60Hz tick
  useEffect(() => {
    const runner = createTypedCartRunner({
      card: cart.card as unknown as Record<string, unknown>,
      seed: cart.card.seed ?? 1983,
      initialSave: { best: topBest },
      onSfx: ({ name, note }) => {
        soundEngine.playEngineSfx(name, note);
      },
      onGameOver: ({ score }) => {
        soundEngine.setBgmActive(false);
        soundEngine.playGameOver();
        setPhase("gameOver");
        setFinalScore(score);
        const st = runner.getState();
        const estimatedWave = Math.max(1, Math.floor(st.time / 22) + 1);
        setFinalWave(estimatedWave);

        if (
          !scorePromptedRef.current &&
          qualifiesForLeaderboard(cart.gameId, score, 5)
        ) {
          scorePromptedRef.current = true;
          setShowInitialsModal(true);
          soundEngine.playHighScore();
        }
      },
    });

    runner.setCreateFn(cart.create as unknown as (...args: never[]) => unknown);
    runnerRef.current = runner;
    setPhase("title");
    setShowInitialsModal(false);
    scorePromptedRef.current = false;
    padRef.current = { ...EMPTY_PAD };

    let rafId = 0;
    let lastTime = performance.now();
    let accum = 0;
    const STEP = 1 / 60;
    let imageData: ImageData | null = null;

    const frame = (now: number) => {
      rafId = requestAnimationFrame(frame);
      const dt = Math.min(0.08, (now - lastTime) / 1000);
      lastTime = now;
      accum += dt;

      let steps = 0;
      while (accum >= STEP && steps < 4) {
        runner.stepTick(padRef.current);
        // Clear one-shot start pulse after ticking
        padRef.current.start = false;
        accum -= STEP;
        steps++;
      }

      runner.render();

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext("2d");
        if (ctx) {
          if (!imageData) {
            imageData = ctx.createImageData(RT_W, RT_H);
          }
          runner.writeRgba(imageData.data);
          ctx.putImageData(imageData, 0, 0);
        }
      }
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      runnerRef.current = null;
      soundEngine.setBgmActive(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart]);

  // Keyboard listener mapped to engine/runtime.js virtual arcade pad
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showInitialsModal) return;
      const key = e.key;
      const lower = key.toLowerCase();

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

      const mode = runnerRef.current?.getState().mode ?? "title";
      if (mode === "title" || mode === "gameover") {
        if ((key === " " || key === "Enter") && !e.repeat) {
          handleStart();
        } else if (key === "Escape" && !e.repeat) {
          onBackToHub();
        }
        return;
      }

      if (key === "Escape" && !e.repeat) {
        handleTitle();
        return;
      }
      if (lower === "p" && !e.repeat && runnerRef.current) {
        const paused = runnerRef.current.getState().paused;
        runnerRef.current.setPaused(!paused);
        return;
      }

      if (key === "ArrowLeft" || lower === "a") padRef.current.left = true;
      if (key === "ArrowRight" || lower === "d") padRef.current.right = true;
      if (key === "ArrowUp" || lower === "w") padRef.current.up = true;
      if (key === "ArrowDown" || lower === "s") padRef.current.down = true;
      if (key === " " || lower === "z") padRef.current.a = true;
      if (lower === "x" || key === "Shift") padRef.current.b = true;
      if (key === "Enter") padRef.current.start = true;
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const key = e.key;
      const lower = key.toLowerCase();
      if (key === "ArrowLeft" || lower === "a") padRef.current.left = false;
      if (key === "ArrowRight" || lower === "d") padRef.current.right = false;
      if (key === "ArrowUp" || lower === "w") padRef.current.up = false;
      if (key === "ArrowDown" || lower === "s") padRef.current.down = false;
      if (key === " " || lower === "z") padRef.current.a = false;
      if (lower === "x" || key === "Shift") padRef.current.b = false;
      if (key === "Enter") padRef.current.start = false;
    };

    const onBlur = () => {
      padRef.current = { ...EMPTY_PAD };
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

  const setBtn = (btn: keyof RawPadInput, down: boolean) => {
    if (down) soundEngine.unlock();
    padRef.current[btn] = down;
  };

  return (
    <>
      <div className="crt-bezel">
        <div
          className="crt-viewport"
          onClick={() => {
            soundEngine.unlock();
            const mode = runnerRef.current?.getState().mode ?? "title";
            if ((mode === "title" || mode === "gameover") && !showInitialsModal) {
              handleStart();
            }
          }}
        >
          <canvas
            ref={canvasRef}
            width={RT_W}
            height={RT_H}
            className="crt-canvas"
            aria-label={`Rank-in-Maps ${meta.title} Gameplay Screen`}
          />
          {scanlinesOn && <div className="crt-scanlines" aria-hidden="true" />}

          {showInitialsModal && (
            <div className="initials-modal" onClick={(e) => e.stopPropagation()}>
              <div className="initials-card">
                <div className="initials-title">
                  NEW {meta.shortTag} HIGH SCORE!
                </div>
                <div className="initials-sub">
                  SCORE {String(finalScore).padStart(6, "0")} • STAGE {finalWave}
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

      {/* Mobile / Touch Arcade Pad for Classic Runtime Cartridges */}
      <div className="touch-deck">
        <div className="touch-dpad">
          <div />
          <button
            type="button"
            className="touch-key"
            aria-label="Up"
            onPointerDown={() => setBtn("up", true)}
            onPointerUp={() => setBtn("up", false)}
            onPointerLeave={() => setBtn("up", false)}
          >
            ▲
          </button>
          <div />
          <button
            type="button"
            className="touch-key"
            aria-label="Left"
            onPointerDown={() => setBtn("left", true)}
            onPointerUp={() => setBtn("left", false)}
            onPointerLeave={() => setBtn("left", false)}
          >
            ◀
          </button>
          <button
            type="button"
            className="touch-key"
            aria-label="Down"
            onPointerDown={() => setBtn("down", true)}
            onPointerUp={() => setBtn("down", false)}
            onPointerLeave={() => setBtn("down", false)}
          >
            ▼
          </button>
          <button
            type="button"
            className="touch-key"
            aria-label="Right"
            onPointerDown={() => setBtn("right", true)}
            onPointerUp={() => setBtn("right", false)}
            onPointerLeave={() => setBtn("right", false)}
          >
            ▶
          </button>
        </div>

        <div className="touch-action-pair">
          {cart.controls.actionBLabel && phase === "playing" && (
            <button
              type="button"
              className="touch-key touch-b-btn"
              onPointerDown={() => setBtn("b", true)}
              onPointerUp={() => setBtn("b", false)}
              onPointerLeave={() => setBtn("b", false)}
            >
              {cart.controls.actionBLabel}
            </button>
          )}
          <button
            type="button"
            className="touch-serve-btn"
            onPointerDown={() => {
              soundEngine.unlock();
              if (phase === "title" || phase === "gameOver") {
                handleStart();
              } else {
                setBtn("a", true);
              }
            }}
            onPointerUp={() => setBtn("a", false)}
            onPointerLeave={() => setBtn("a", false)}
          >
            {phase === "title" || phase === "gameOver"
              ? "START\nGAME"
              : cart.controls.actionALabel}
          </button>
        </div>
      </div>
    </>
  );
};
