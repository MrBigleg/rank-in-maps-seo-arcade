import React, { useEffect, useState } from "react";
import {
  ARCADE_CATALOG,
  type ArcadeGameMeta,
  type GameId,
} from "../games/catalog";
import { soundEngine } from "../shared/sound";
import { isConvexLive } from "../lib/convexLeaderboard";

interface ArcadeHubProps {
  unlockedModules: number[];
  mapsConfigured: boolean;
  scanlinesOn: boolean;
  onLaunchGame: (gameId: GameId) => void;
}

export const ArcadeHub: React.FC<ArcadeHubProps> = ({
  unlockedModules,
  mapsConfigured,
  scanlinesOn,
  onLaunchGame,
}) => {
  const [selectedIndex, setSelectedIndex] = useState<number>(0);
  const selectedGame: ArcadeGameMeta =
    ARCADE_CATALOG[selectedIndex] || ARCADE_CATALOG[0];

  const isUnlocked = (game: ArcadeGameMeta) =>
    game.built && unlockedModules.includes(game.academyModule);

  const builtCount = ARCADE_CATALOG.filter((g) => g.built).length;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key;
      if (
        key === "ArrowUp" ||
        key === "ArrowDown" ||
        key === "ArrowLeft" ||
        key === "ArrowRight"
      ) {
        e.preventDefault();
        soundEngine.unlock();
        soundEngine.playHubSelect();
        setSelectedIndex((prev) => {
          if (key === "ArrowRight") return (prev + 1) % ARCADE_CATALOG.length;
          if (key === "ArrowLeft")
            return (prev - 1 + ARCADE_CATALOG.length) % ARCADE_CATALOG.length;
          if (key === "ArrowDown") return (prev + 3) % ARCADE_CATALOG.length;
          return (prev - 3 + ARCADE_CATALOG.length) % ARCADE_CATALOG.length;
        });
        return;
      }

      if ((key === "Enter" || key === " ") && !e.repeat) {
        const game = ARCADE_CATALOG[selectedIndex];
        if (game && game.built && unlockedModules.includes(game.academyModule)) {
          e.preventDefault();
          soundEngine.unlock();
          soundEngine.playCoinStart();
          onLaunchGame(game.id);
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedIndex, unlockedModules, onLaunchGame]);

  return (
    <div className="crt-bezel">
      <div className="hub-screen">
        {scanlinesOn && <div className="crt-scanlines" aria-hidden="true" />}

        <div className="hub-header">
          <div>
            <div className="hub-kicker">RANK-IN-MAPS ACADEMY ARCADE</div>
            <div className="hub-sub">
              SELECT CARTRIDGE • {builtCount}/12 PLAYABLE NOW
            </div>
          </div>
          <div className="hub-badges">
            <span
              className={`hub-pill ${mapsConfigured ? "live" : "sim"}`}
              title="Server-side Google Maps Platform proxy status"
            >
              MAPS: {mapsConfigured ? "LIVE" : "SIM"}
            </span>
            <span
              className={`hub-pill ${isConvexLive() ? "live" : "sim"}`}
              title="Convex cross-game leaderboard status"
            >
              CONVEX: {isConvexLive() ? "LIVE" : "LOCAL"}
            </span>
          </div>
        </div>

        {/* 12-Game Academy Cartridge Grid */}
        <div
          className="cartridge-grid"
          role="listbox"
          aria-label="12-Game Academy Arcade Selector"
        >
          {ARCADE_CATALOG.map((game, idx) => {
            const playable = isUnlocked(game);
            const active = idx === selectedIndex;
            return (
              <button
                key={game.id}
                type="button"
                role="option"
                aria-selected={active}
                className={`cartridge-card ${playable ? "playable" : "locked"} ${
                  active ? "selected" : ""
                }`}
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playHubSelect();
                  setSelectedIndex(idx);
                }}
                onDoubleClick={() => {
                  if (playable) {
                    soundEngine.unlock();
                    soundEngine.playCoinStart();
                    onLaunchGame(game.id);
                  }
                }}
              >
                <div className="cart-top-row">
                  <span className="cart-num">
                    #{String(game.number).padStart(2, "0")}
                  </span>
                  <span className="cart-year">{game.year}</span>
                </div>
                <div className="cart-title">{game.title}</div>
                <div className="cart-module">
                  MOD {game.academyModule}: {game.moduleTitle}
                </div>
                <div className={`cart-status ${playable ? "ready" : "pending"}`}>
                  {playable ? "★ PLAYABLE" : "🔒 MODULE LOCKED"}
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Cartridge Inspector + Launch Bar */}
        <div className="hub-inspector">
          <div className="hub-inspector-copy">
            <div className="hub-inspector-title">
              #{selectedGame.number} {selectedGame.title} ({selectedGame.year}) —{" "}
              <span className="teal">MOD {selectedGame.academyModule}</span>
            </div>
            <div className="hub-inspector-desc">{selectedGame.tagline}</div>
            <div className="hub-inspector-maps">
              MAPS ENGINE: {selectedGame.mapsFeature}
            </div>
          </div>

          <div className="hub-inspector-cta">
            {isUnlocked(selectedGame) ? (
              <button
                type="button"
                className="arcade-btn gold hub-play-btn"
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playCoinStart();
                  onLaunchGame(selectedGame.id);
                }}
              >
                PLAY {selectedGame.shortTag} ▶
              </button>
            ) : (
              <div className="hub-locked-pill">
                NEXT MILESTONE
                <br />
                MOD {selectedGame.academyModule}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
