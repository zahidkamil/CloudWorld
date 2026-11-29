import type { CSSProperties } from 'react';
import { useSession } from '@/app/store';
import { WorldPreviewArt } from '@/ui/landing/WorldPreviewArt';
import { ALL_WORLDS } from '@/themes/worlds';
import { BackIcon, LockIcon, StarIcon } from './icons';
import { MenuBackground } from './MenuBackground';
import './menu.css';

export function WorldSelect() {
  const goTo = useSession((s) => s.goTo);
  const graph = useSession((s) => s.graph);
  const openImport = useSession((s) => s.openImport);
  const defaultWorld = useSession((s) => s.settings.defaultWorld);
  const enterWorld = useSession((s) => s.enterWorld);

  return (
    <main className="menu-screen select-screen">
      <MenuBackground />
      <header className="menu-header">
        <button type="button" className="back-button" onClick={() => goTo('title')}>
          <BackIcon /> Back
        </button>
        <div className="menu-header__titles">
          <p className="menu-kicker">World select</p>
          <h1>Choose your world</h1>
          <p className="menu-sub">Where should your cloud come to life?</p>
        </div>
        <div className="plan-chip">
          <span className={`status-dot${graph ? ' is-on' : ''}`} aria-hidden="true" />
          <span>{graph ? `${graph.resources.length} resources loaded` : 'No plan loaded'}</span>
          <button type="button" className="link-button" onClick={openImport}>
            {graph ? 'Change plan' : 'Load a Terraform plan'}
          </button>
        </div>
      </header>

      <ul className="world-tiles">
        {ALL_WORLDS.map((world) => (
          <li key={world.id}>
            <button
              type="button"
              className={`world-tile${world.available ? '' : ' is-locked'}`}
              style={{ '--accent': world.accent } as CSSProperties}
              disabled={!world.available}
              onClick={() => enterWorld(world.id)}
              aria-label={`${world.name}. ${world.available ? world.tagline : 'Coming soon'}`}
            >
              <span className="world-tile__art">
                <WorldPreviewArt themeId={world.id} />
                {!world.available && (
                  <span className="world-tile__lock">
                    <LockIcon />
                    <span>Coming soon</span>
                  </span>
                )}
                {world.id === defaultWorld && (
                  <span className="badge badge--star">
                    <StarIcon /> Default
                  </span>
                )}
              </span>
              <span className="world-tile__body">
                <span className="world-tile__name">{world.name}</span>
                <span className="world-tile__tagline">{world.tagline}</span>
                <span className="world-tile__blurb">{world.blurb}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </main>
  );
}
