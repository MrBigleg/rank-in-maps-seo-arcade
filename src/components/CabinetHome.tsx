import React, { useCallback, useEffect, useRef, useState } from "react";
import { ArcadeStage } from "../stage/ArcadeStage";
import { getCabinetSkinForGame } from "../skin/arcadeCabinetSkins";
import { humController } from "../audio/hum";
import { soundEngine } from "../shared/sound";
import { ARCADE_CATALOG, getGameMeta, type GameId } from "../games/catalog";
import { TapperGame } from "../games/tapper/TapperGame";
import { PaperboyGame } from "../games/paperboy/PaperboyGame";
import { ClassicCartGame } from "../games/classics/ClassicCartGame";
import { CLASSIC_CARTS } from "../games/classics/registry";
import { isClassicGameId } from "../games/classics/types";
import {
  fetchLeaderboard,
  getLeaderboardSync,
  type ConvexLeaderboardEntry,
} from "../lib/convexLeaderboard";
import { fetchMapsStatus } from "../lib/mapsClient";

const BUILT_COUNT = ARCADE_CATALOG.filter((g) => g.built).length;

export const CabinetHome: React.FC = () => {
  const stageWrapRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<ArcadeStage | null>(null);

  const [bootReady, setBootReady] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [activeGame, setActiveGame] = useState<GameId | null>(null);

  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [leaderboardScope, setLeaderboardScope] = useState<"all" | "selected">(
    "all"
  );
  const [highScores, setHighScores] = useState<ConvexLeaderboardEntry[]>(() =>
    getLeaderboardSync("all", 5)
  );
  const [mapsConfigured, setMapsConfigured] = useState(false);

  const [muted, setMuted] = useState<boolean>(() => soundEngine.isMuted());
  const [bgmOn, setBgmOn] = useState<boolean>(() => soundEngine.isBgmEnabled());
  const [scanlinesOn, setScanlinesOn] = useState(true);

  const [gameDeck, setGameDeck] = useState<{
    phase: string;
    onPrimaryAction: () => void;
    onTitleAction: () => void;
  } | null>(null);

  const selectedMeta = ARCADE_CATALOG[selectedIndex] || ARCADE_CATALOG[0];
  const activeMeta = activeGame ? getGameMeta(activeGame) : null;
  const activeClassicCart =
    activeGame && isClassicGameId(activeGame)
      ? CLASSIC_CARTS[activeGame]
      : null;

  const refreshLeaderboard = useCallback(async (filter: GameId | "all") => {
    const scores = await fetchLeaderboard(filter, 5);
    setHighScores(scores);
  }, []);

  // Keep leaderboard synchronized with active game or home filter
  useEffect(() => {
    const filter: GameId | "all" = activeGame
      ? activeGame
      : leaderboardScope === "selected"
      ? selectedMeta.id
      : "all";
    setHighScores(getLeaderboardSync(filter, 5));
    void refreshLeaderboard(filter);
  }, [activeGame, leaderboardScope, selectedMeta.id, refreshLeaderboard]);

  // Check server-side Google Maps Platform key status
  useEffect(() => {
    void fetchMapsStatus().then((res) => setMapsConfigured(res.configured));
  }, []);

  // Sync mute state with original CRT hum controller
  useEffect(() => {
    humController.setMuted(muted);
  }, [muted]);

  // Mount and initialize the original 3D ArcadeStage cabinet room
  useEffect(() => {
    const container = stageWrapRef.current;
    if (!container) return;

    let cancelled = false;
    const stage = new ArcadeStage(container);
    stageRef.current = stage;

    void stage
      .init()
      .then(() => {
        if (cancelled) return;
        const initialSkin = getCabinetSkinForGame(ARCADE_CATALOG[0].id);
        stage.setPreviewState({
          step: "switch",
          buildMode: false,
          mockGameKey: initialSkin.mockKey,
          genre: initialSkin.genre,
          arcadeName: "RANK-IN-MAPS",
        });
        stage.setStepCamera("switch", true);
        void stage.startSwitchTransition({
          marquee: initialSkin.marquee,
          side: initialSkin.side,
          trim: initialSkin.trim,
          body: initialSkin.body,
          btn: initialSkin.btn,
          buttons: initialSkin.buttons,
        });
        setBootReady(true);
      })
      .catch(() => {
        if (!cancelled) setBootReady(true);
      });

    return () => {
      cancelled = true;
      stageRef.current = null;
      stage.destroy();
    };
  }, []);

  const applyCartridgeToStage = useCallback((gameId: GameId) => {
    const stage = stageRef.current;
    if (!stage) return;
    const skin = getCabinetSkinForGame(gameId);
    stage.setPreviewState({
      step: "switch",
      buildMode: false,
      mockGameKey: skin.mockKey,
      genre: skin.genre,
      arcadeName: "RANK-IN-MAPS",
    });
    void stage.startSwitchTransition({
      marquee: skin.marquee,
      side: skin.side,
      trim: skin.trim,
      body: skin.body,
      btn: skin.btn,
      buttons: skin.buttons,
    });
    stage.pulseCabinetFx("select", 0.45);
  }, []);

  const handleSelectIndex = useCallback(
    (nextIdx: number) => {
      const wrapped =
        ((nextIdx % ARCADE_CATALOG.length) + ARCADE_CATALOG.length) %
        ARCADE_CATALOG.length;
      if (wrapped === selectedIndex) return;
      setSelectedIndex(wrapped);
      soundEngine.unlock();
      humController.playChime("select");
      applyCartridgeToStage(ARCADE_CATALOG[wrapped].id);
    },
    [selectedIndex, applyCartridgeToStage]
  );

  const handleLaunchSelected = useCallback(
    (gameId?: GameId) => {
      const targetMeta = gameId ? getGameMeta(gameId) : selectedMeta;
      if (!targetMeta.built) return;
      const idx = ARCADE_CATALOG.findIndex((g) => g.id === targetMeta.id);
      if (idx >= 0 && idx !== selectedIndex) {
        setSelectedIndex(idx);
        applyCartridgeToStage(targetMeta.id);
      }
      soundEngine.unlock();
      soundEngine.playCoinStart();
      humController.playChime("poweron");
      setShowLeaderboard(false);
      setGameDeck(null);
      setActiveGame(targetMeta.id);

      const stage = stageRef.current;
      if (stage) {
        stage.setStepCamera("play");
        stage.pulseCabinetFx("start", 0.7);
      }
    },
    [selectedMeta, selectedIndex, applyCartridgeToStage]
  );

  const handleReturnToCabinet = useCallback(() => {
    soundEngine.setBgmActive(false);
    soundEngine.playHubSelect();
    humController.playChime("poweroff");
    setGameDeck(null);
    setActiveGame(null);

    const stage = stageRef.current;
    if (stage) {
      stage.useAttractScreen(true);
      stage.setStepCamera("switch");
      stage.pulseCabinetFx("select", 0.35);
    }
  }, []);

  const handleScoreSubmitted = useCallback(() => {
    const filter: GameId | "all" = activeGame
      ? activeGame
      : leaderboardScope === "selected"
      ? selectedMeta.id
      : "all";
    void refreshLeaderboard(filter);
  }, [activeGame, leaderboardScope, selectedMeta.id, refreshLeaderboard]);

  // Keyboard navigation on the 3D cabinet homescreen + 3D joystick/button reactivity during play
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      if (activeGame) {
        stageRef.current?.pressCabinetButton(e.key);
        if (e.key === "Escape") {
          e.preventDefault();
          handleReturnToCabinet();
        }
        return;
      }

      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        e.preventDefault();
        handleSelectIndex(selectedIndex - 1);
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        e.preventDefault();
        handleSelectIndex(selectedIndex + 1);
      } else if (e.key === "Enter" || e.key === " ") {
        if (selectedMeta.built) {
          e.preventDefault();
          handleLaunchSelected(selectedMeta.id);
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    activeGame,
    selectedIndex,
    selectedMeta,
    handleSelectIndex,
    handleLaunchSelected,
    handleReturnToCabinet,
  ]);

  const toggleMuteAll = () => {
    const nextMuted = soundEngine.toggleMute();
    humController.setMuted(nextMuted);
    setMuted(nextMuted);
  };

  return (
    <>
      {/* Original 3D Cozy Dusk Arcade Cabinet Stage */}
      <div
        ref={stageWrapRef}
        className="stage-wrap"
        aria-label="3D Rank-in-Maps Arcade Cabinet"
      />

      {/* Original Initial Boot Loader */}
      <div className={`boot-loader ${bootReady ? "done" : ""}`}>
        <div className="boot-loader-logo">
          <i />
          <span>rank-in-maps arcade</span>
        </div>
        <div className="boot-loader-bar">
          <span />
        </div>
        <div className="boot-loader-sub">warming up the 1983 CRT cabinet…</div>
      </div>

      {/* Original Playglow Floating UI Shell */}
      <div id="ui" data-state={activeGame ? "play" : "switch"}>
        <div className="scrim" />

        {/* Permanent Top-Left Wordmark */}
        <div className="wordmark">
          <i />
          <span>rank-in-maps arcade</span>
        </div>

        {/* Top-Right Compact Chrome Controls */}
        <div className="top-chrome-right">
          {!activeGame && (
            <div
              className={`chrome-pill ${mapsConfigured ? "maps-live" : ""}`}
              title="Google Maps Platform server-side proxy status"
            >
              <span
                className={`chrome-dot ${mapsConfigured ? "live" : ""}`}
              />
              <span>{mapsConfigured ? "MAPS LIVE" : "MAPS DEMO"}</span>
            </div>
          )}

          {!activeGame && (
            <button
              type="button"
              className={`chrome-pill ${showLeaderboard ? "active" : ""}`}
              onClick={() => {
                humController.playChime("click");
                setShowLeaderboard((v) => !v);
              }}
            >
              <span>★ TOP 5</span>
            </button>
          )}

          <button
            type="button"
            className="chrome-pill"
            onClick={toggleMuteAll}
            title={muted ? "Unmute arcade sound" : "Mute arcade sound"}
          >
            <span>{muted ? "SOUND OFF" : "SOUND ON"}</span>
          </button>
        </div>

        {/* Floating Top-5 High-Score Drawer on Home */}
        {!activeGame && showLeaderboard && (
          <aside className="hs-floating-card" aria-label="High Score Table">
            <div className="hs-floating-head">
              <span className="hs-floating-title">
                {leaderboardScope === "all"
                  ? "RANK-IN-MAPS ALL-TIME TOP 5"
                  : `${selectedMeta.title} TOP 5`}
              </span>
              <button
                type="button"
                className="hs-floating-toggle"
                onClick={() => {
                  humController.playChime("click");
                  setLeaderboardScope((prev) =>
                    prev === "all" ? "selected" : "all"
                  );
                }}
              >
                {leaderboardScope === "all" ? selectedMeta.shortTag : "ALL"}
              </button>
            </div>
            <ol className="hs-floating-list">
              {highScores.slice(0, 5).map((entry, idx) => {
                const gMeta = getGameMeta(entry.gameId);
                return (
                  <li
                    key={entry.id || `${entry.agentTag}-${entry.score}-${idx}`}
                    className={`hs-floating-row ${idx === 0 ? "top" : ""}`}
                  >
                    <span className="hs-floating-left">
                      <span>#{idx + 1}</span>
                      <span>{entry.agentTag}</span>
                      {leaderboardScope === "all" && (
                        <span className="hs-floating-badge">
                          {gMeta.shortTag}
                        </span>
                      )}
                    </span>
                    <span>{String(entry.score).padStart(6, "0")}</span>
                  </li>
                );
              })}
            </ol>
          </aside>
        )}

        {/* HOME STATE: Original 3D Cabinet Switcher Showcase */}
        <section className="state s-switch">
          <div className="host cabinet-host">
            <div className="step">
              MOD {String(selectedMeta.academyModule).padStart(2, "0")} / 12 ·{" "}
              {selectedMeta.year} · {selectedMeta.moduleTitle.toUpperCase()} ·{" "}
              {BUILT_COUNT} PLAYABLE
            </div>

            <div className="say">
              {selectedMeta.number === 1
                ? "5-Star Tapper"
                : selectedMeta.title}
            </div>

            <p className="cabinet-tagline">{selectedMeta.tagline}</p>

            {/* 12-Game Academy Cartridge Chips */}
            <div
              className="cabinet-chips"
              role="tablist"
              aria-label="Rank-in-Maps Arcade Cartridges"
            >
              {ARCADE_CATALOG.map((game, idx) => {
                const isSelected = idx === selectedIndex;
                return (
                  <button
                    key={game.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    className={`cabinet-chip ${isSelected ? "on" : ""} ${
                      !game.built ? "locked" : ""
                    }`}
                    onClick={() => handleSelectIndex(idx)}
                  >
                    <span className="cabinet-chip-num">
                      {String(game.number).padStart(2, "0")}
                    </span>
                    <span>{game.title}</span>
                    {!game.built && <span aria-hidden="true">🔒</span>}
                  </button>
                );
              })}
            </div>

            {/* Primary Launch CTA + Original Prev/Next Arrows */}
            <div className="row">
              {selectedMeta.built ? (
                <button
                  type="button"
                  className="pill primary"
                  onClick={() => handleLaunchSelected(selectedMeta.id)}
                >
                  <span>PLAY {selectedMeta.title}</span>
                  <span aria-hidden="true">▶</span>
                </button>
              ) : (
                <button
                  type="button"
                  className="pill locked-pill"
                  disabled
                  aria-disabled="true"
                >
                  <span>LOCKED · NEXT MILESTONE</span>
                </button>
              )}

              <div className="arrows" aria-label="Switch cabinet cartridge">
                <button
                  type="button"
                  aria-label="Previous game"
                  onClick={() => handleSelectIndex(selectedIndex - 1)}
                >
                  ←
                </button>
                <button
                  type="button"
                  aria-label="Next game"
                  onClick={() => handleSelectIndex(selectedIndex + 1)}
                >
                  →
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* PLAY STATE: Floating Corner Controls over Zoomed-In 3D Cabinet */}
        <section className="state s-play">
          <div className="corner l">
            <button
              type="button"
              className="pill ghost"
              onClick={handleReturnToCabinet}
            >
              <span>◀ CABINET</span>
            </button>
          </div>

          <div className="corner r">
            {gameDeck &&
              (gameDeck.phase === "title" || gameDeck.phase === "gameOver" ? (
                <button
                  type="button"
                  className="pill primary"
                  onClick={gameDeck.onPrimaryAction}
                >
                  <span>
                    {gameDeck.phase === "gameOver"
                      ? "PLAY AGAIN"
                      : "INSERT COIN"}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  className="pill ghost"
                  onClick={gameDeck.onTitleAction}
                >
                  <span>TITLE</span>
                </button>
              ))}

            <button
              type="button"
              className="pill ghost"
              onClick={() => setBgmOn(soundEngine.toggleBgm())}
            >
              <span>{bgmOn && !muted ? "BGM ON" : "BGM OFF"}</span>
            </button>

            <button
              type="button"
              className="pill ghost"
              onClick={() => setScanlinesOn((v) => !v)}
            >
              <span>{scanlinesOn ? "CRT ON" : "CRT OFF"}</span>
            </button>
          </div>
        </section>
      </div>

      {/* Active Game CRT Play Overlay (when a cartridge is launched) */}
      {activeGame && activeMeta && (
        <div
          className="cabinet-play-backdrop"
          role="dialog"
          aria-label={`${activeMeta.title} Arcade Cabinet Screen`}
        >
          <div className="cabinet-play-shell">
            <header className="play-top-bar">
              <div>
                <div className="play-game-title">
                  RANK-IN-MAPS · {activeMeta.title} ({activeMeta.year})
                </div>
                <div className="play-game-sub">
                  MOD {String(activeMeta.academyModule).padStart(2, "0")}:{" "}
                  {activeMeta.moduleTitle.toUpperCase()}
                </div>
              </div>

              <div className="play-hs-strip" aria-label="Top High Scores">
                {highScores.slice(0, 3).map((entry, idx) => (
                  <span
                    key={entry.id || `${entry.agentTag}-${idx}`}
                    className={`play-hs-pill ${idx === 0 ? "first" : ""}`}
                  >
                    <span>#{idx + 1}</span>
                    <span>{entry.agentTag}</span>
                    <span>{String(entry.score).padStart(6, "0")}</span>
                  </span>
                ))}
              </div>
            </header>

            {activeGame === "tapper" && (
              <TapperGame
                highScores={highScores}
                scanlinesOn={scanlinesOn}
                onScoreSubmitted={handleScoreSubmitted}
                onBackToHub={handleReturnToCabinet}
                onDeckStateChange={setGameDeck}
              />
            )}

            {activeGame === "paperboy" && (
              <PaperboyGame
                highScores={highScores}
                scanlinesOn={scanlinesOn}
                onScoreSubmitted={handleScoreSubmitted}
                onBackToHub={handleReturnToCabinet}
                onDeckStateChange={setGameDeck}
              />
            )}

            {activeClassicCart && (
              <ClassicCartGame
                key={activeClassicCart.gameId}
                cart={activeClassicCart}
                highScores={highScores}
                scanlinesOn={scanlinesOn}
                onScoreSubmitted={handleScoreSubmitted}
                onBackToHub={handleReturnToCabinet}
                onDeckStateChange={setGameDeck}
              />
            )}

            <footer className="play-footer-bar">
              <div className="play-key-legend">
                {activeGame === "tapper" ? (
                  <>
                    <span>
                      <span className="play-key-cap">↑ ↓</span> LANES
                    </span>
                    <span>
                      <span className="play-key-cap">← →</span> PINS
                    </span>
                    <span>
                      <span className="play-key-cap">SPACE</span> SLIDE 5★
                    </span>
                  </>
                ) : activeGame === "paperboy" ? (
                  <>
                    <span>
                      <span className="play-key-cap">← →</span> STEER
                    </span>
                    <span>
                      <span className="play-key-cap">↑ ↓</span> SPEED
                    </span>
                    <span>
                      <span className="play-key-cap">SPACE</span> TOSS NAP
                    </span>
                  </>
                ) : activeClassicCart ? (
                  activeClassicCart.controls.keys.map((k) => (
                    <span key={k.cap}>
                      <span className="play-key-cap">{k.cap}</span> {k.label}
                    </span>
                  ))
                ) : null}
                <span>
                  <span className="play-key-cap">ESC</span> CABINET
                </span>
              </div>
            </footer>
          </div>
        </div>
      )}
    </>
  );
};

export default CabinetHome;
