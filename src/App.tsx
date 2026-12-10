import React, { useCallback, useEffect, useState } from "react";
import "./styles/arcade.css";
import { ArcadeHub } from "./components/ArcadeHub";
import { TapperGame } from "./games/tapper/TapperGame";
import { PaperboyGame } from "./games/paperboy/PaperboyGame";
import { ClassicCartGame } from "./games/classics/ClassicCartGame";
import { CLASSIC_CARTS } from "./games/classics/registry";
import { isClassicGameId } from "./games/classics/types";
import { ARCADE_CATALOG, getGameMeta, type GameId } from "./games/catalog";
import {
  fetchLeaderboard,
  getLeaderboardSync,
  getUnlockedModules,
  type ConvexLeaderboardEntry,
} from "./lib/convexLeaderboard";
import { fetchMapsStatus } from "./lib/mapsClient";
import { soundEngine } from "./shared/sound";

type CabinetView = "hub" | GameId;

const BUILT_FILTER_CYCLE: readonly (GameId | "all")[] = [
  "all",
  ...ARCADE_CATALOG.filter((g) => g.built).map((g) => g.id),
];

export const App: React.FC = () => {
  const [view, setView] = useState<CabinetView>("hub");
  const [leaderboardFilter, setLeaderboardFilter] = useState<GameId | "all">(
    "all"
  );
  const [highScores, setHighScores] = useState<ConvexLeaderboardEntry[]>(() =>
    getLeaderboardSync("all", 5)
  );
  const [unlockedModules] = useState<number[]>(() => getUnlockedModules());
  const [mapsConfigured, setMapsConfigured] = useState<boolean>(false);

  const [muted, setMuted] = useState<boolean>(() => soundEngine.isMuted());
  const [bgmOn, setBgmOn] = useState<boolean>(() => soundEngine.isBgmEnabled());
  const [scanlinesOn, setScanlinesOn] = useState<boolean>(true);

  const [gameDeck, setGameDeck] = useState<{
    phase: string;
    onPrimaryAction: () => void;
    onTitleAction: () => void;
  } | null>(null);

  const refreshLeaderboard = useCallback(async (filter: GameId | "all") => {
    const scores = await fetchLeaderboard(filter, 5);
    setHighScores(scores);
  }, []);

  // Sync leaderboard filter to the active game (or selected Hub filter)
  useEffect(() => {
    const targetFilter: GameId | "all" =
      view === "hub" ? leaderboardFilter : view;
    setHighScores(getLeaderboardSync(targetFilter, 5));
    void refreshLeaderboard(targetFilter);
  }, [view, leaderboardFilter, refreshLeaderboard]);

  // Check server-side Google Maps Platform key status once on mount
  useEffect(() => {
    void fetchMapsStatus().then((res) => setMapsConfigured(res.configured));
  }, []);

  const handleLaunchGame = useCallback((gameId: GameId) => {
    const meta = getGameMeta(gameId);
    if (meta.built) {
      setGameDeck(null);
      setView(gameId);
    }
  }, []);

  const handleReturnToHub = useCallback(() => {
    soundEngine.setBgmActive(false);
    soundEngine.playHubSelect();
    setGameDeck(null);
    setView("hub");
  }, []);

  const handleScoreSubmitted = useCallback(() => {
    const activeFilter: GameId | "all" =
      view === "hub" ? leaderboardFilter : view;
    void refreshLeaderboard(activeFilter);
  }, [view, leaderboardFilter, refreshLeaderboard]);

  const activeMeta = view === "hub" ? null : getGameMeta(view);
  const activeClassicCart =
    view !== "hub" && isClassicGameId(view) ? CLASSIC_CARTS[view] : null;

  const filterLabel =
    leaderboardFilter === "all"
      ? "ALL\nTOP 5"
      : `${getGameMeta(leaderboardFilter).shortTag}\nTOP 5`;

  return (
    <main className="arcade-room">
      <section
        className="arcade-cabinet"
        aria-label="Rank-in-Maps 1980s Multi-Game Arcade Cabinet"
      >
        {/* Illuminated 1983 Marquee */}
        <header className="cabinet-marquee">
          <div className="marquee-brand">
            <h1 className="marquee-title">RANK-IN-MAPS.COM</h1>
            <p className="marquee-sub">
              {activeMeta
                ? `MOD ${activeMeta.academyModule}: ${activeMeta.title} (${activeMeta.year}) • ${activeMeta.moduleTitle.toUpperCase()}`
                : "AGENT GABRIEL'S 1980s ACADEMY ARCADE • 12-GAME CABINET"}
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

        {/* Shared Cross-Game Convex High-Score Table at the Top */}
        <section className="highscore-strip" aria-label="High Score Table">
          <div className="highscore-heading">
            {view === "hub" ? (
              <button
                type="button"
                className="hs-filter-btn"
                title="Cycle leaderboard filter across All Games and playable cartridges"
                onClick={() => {
                  soundEngine.playHubSelect();
                  setLeaderboardFilter((prev) => {
                    const idx = BUILT_FILTER_CYCLE.indexOf(prev);
                    return BUILT_FILTER_CYCLE[
                      (idx + 1) % BUILT_FILTER_CYCLE.length
                    ];
                  });
                }}
              >
                {filterLabel}
              </button>
            ) : (
              <>
                {activeMeta?.shortTag}
                <br />
                TOP 5
              </>
            )}
          </div>

          <ol className="highscore-list">
            {highScores.slice(0, 5).map((entry, idx) => {
              const gMeta = getGameMeta(entry.gameId);
              return (
                <li
                  key={entry.id || `${entry.agentTag}-${entry.score}-${idx}`}
                  className={`highscore-item ${idx === 0 ? "top-rank" : ""}`}
                >
                  <span className="hs-rank-name">
                    <span>#{idx + 1}</span>
                    <span>{entry.agentTag}</span>
                    {view === "hub" && leaderboardFilter === "all" && (
                      <span className="hs-game-tag">{gMeta.shortTag}</span>
                    )}
                  </span>
                  <span className="hs-score">
                    {String(entry.score).padStart(6, "0")}
                  </span>
                </li>
              );
            })}
          </ol>
        </section>

        {/* Active CRT View: Hub OR Tapper OR Paperboy OR Adapted Classic Cartridge */}
        {view === "hub" && (
          <ArcadeHub
            unlockedModules={unlockedModules}
            mapsConfigured={mapsConfigured}
            scanlinesOn={scanlinesOn}
            onLaunchGame={handleLaunchGame}
          />
        )}

        {view === "tapper" && (
          <TapperGame
            highScores={highScores}
            scanlinesOn={scanlinesOn}
            onScoreSubmitted={handleScoreSubmitted}
            onBackToHub={handleReturnToHub}
            onDeckStateChange={setGameDeck}
          />
        )}

        {view === "paperboy" && (
          <PaperboyGame
            highScores={highScores}
            scanlinesOn={scanlinesOn}
            onScoreSubmitted={handleScoreSubmitted}
            onBackToHub={handleReturnToHub}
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
            onBackToHub={handleReturnToHub}
            onDeckStateChange={setGameDeck}
          />
        )}

        {/* Shared Control Deck Footer */}
        <footer className="cabinet-deck">
          <div className="deck-controls-legend">
            {view === "hub" ? (
              <>
                <span className="key-badge">
                  <span className="key-cap">ARROWS</span> BROWSE
                </span>
                <span className="key-badge">
                  <span className="key-cap">ENTER</span> LAUNCH GAME
                </span>
              </>
            ) : view === "tapper" ? (
              <>
                <span className="key-badge">
                  <span className="key-cap">↑ ↓</span> LANES
                </span>
                <span className="key-badge">
                  <span className="key-cap">← →</span> PINS
                </span>
                <span className="key-badge">
                  <span className="key-cap">SPACE</span> SLIDE 5★
                </span>
              </>
            ) : view === "paperboy" ? (
              <>
                <span className="key-badge">
                  <span className="key-cap">← →</span> STEER
                </span>
                <span className="key-badge">
                  <span className="key-cap">↑ ↓</span> SPEED
                </span>
                <span className="key-badge">
                  <span className="key-cap">SPACE</span> TOSS NAP
                </span>
              </>
            ) : activeClassicCart ? (
              <>
                {activeClassicCart.controls.keys.map((item) => (
                  <span key={item.cap} className="key-badge">
                    <span className="key-cap">{item.cap}</span> {item.label}
                  </span>
                ))}
              </>
            ) : null}
          </div>

          <div className="deck-actions">
            {view !== "hub" && (
              <button
                type="button"
                className="arcade-btn"
                onClick={handleReturnToHub}
              >
                ◀ HUB
              </button>
            )}

            {view !== "hub" &&
              gameDeck &&
              (gameDeck.phase === "title" || gameDeck.phase === "gameOver" ? (
                <button
                  type="button"
                  className="arcade-btn gold"
                  onClick={gameDeck.onPrimaryAction}
                >
                  {gameDeck.phase === "gameOver" ? "PLAY AGAIN" : "INSERT COIN"}
                </button>
              ) : (
                <button
                  type="button"
                  className="arcade-btn"
                  onClick={gameDeck.onTitleAction}
                >
                  TITLE
                </button>
              ))}

            <button
              type="button"
              className={`arcade-btn ${!muted ? "active" : ""}`}
              onClick={() => setMuted(soundEngine.toggleMute())}
            >
              {muted ? "SFX: OFF" : "SFX: ON"}
            </button>
            <button
              type="button"
              className={`arcade-btn ${bgmOn && !muted ? "active" : ""}`}
              onClick={() => setBgmOn(soundEngine.toggleBgm())}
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
