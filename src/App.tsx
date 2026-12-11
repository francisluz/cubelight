import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoadingScreen } from './components/brand/LoadingScreen';
import { TopBar } from './components/shell/TopBar';
import { Segmented } from './components/ui';
import { hydrateCustomProject } from './data/projects';
import { buildFileText, downloadText, newItemKey, newPackId, packEntries, packMembers } from './format/appFiles';
import { nextSpot } from './format/cubelight';
import { LibraryScreen } from './screens/LibraryScreen';
import { BuildScreen, useBuildContext } from './screens/BuildScreen';
import { useRoute, useViewport, type Route } from './state/router';
import { originOf, useCubelight, type CubelightStore } from './state/useCubelight';
import { useEntrySync, type EntrySyncState } from './state/entrySync';
import { AccountButton } from './components/shell/AccountButton';
import { AiKeyDialog } from './components/AiKey';
import { OPEN_KEY_DIALOG_EVENT } from './lib/ownKey';
import type { BuildProject, SavedPack, SerializedCustomProject } from './types/project';
import type { AiProject } from './lib/describe';

const MaterialsScreen = lazy(() => import('./screens/MaterialsScreen').then((m) => ({ default: m.MaterialsScreen })));
const LayerGridScreen = lazy(() => import('./screens/LayerGridScreen').then((m) => ({ default: m.LayerGridScreen })));
const ImportScreen = lazy(() => import('./screens/ImportScreen').then((m) => ({ default: m.ImportScreen })));
const NewProjectScreen = lazy(() => import('./screens/NewProjectScreen').then((m) => ({ default: m.NewProjectScreen })));
const AiResultScreen = lazy(() => import('./screens/AiResultScreen').then((m) => ({ default: m.AiResultScreen })));
const EditorScreen = lazy(() => import('./screens/EditorScreen').then((m) => ({ default: m.EditorScreen })));
const PackScreen = lazy(() => import('./screens/PackScreen').then((m) => ({ default: m.PackScreen })));

type Theme = 'dark' | 'light';
const THEME_KEY = 'cubelight-theme';

function useTheme(): [Theme, () => void] {
  const [theme, setTheme] = useState<Theme>(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0D0D0F' : '#F4F4F2');
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      /* storage refused */
    }
  }, [theme]);
  return [theme, () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))];
}

export default function App() {
  const store = useCubelight();
  const sync = useEntrySync(store);
  const { route, go } = useRoute();
  const viewport = useViewport();
  const [theme, toggleTheme] = useTheme();
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [keyOpen, setKeyOpen] = useState(false);
  useEffect(() => {
    const open = () => setKeyOpen(true);
    window.addEventListener(OPEN_KEY_DIALOG_EVENT, open);
    return () => window.removeEventListener(OPEN_KEY_DIALOG_EVENT, open);
  }, []);

  const exportProject = useCallback(
    (id: string) => {
      const p = store.getProject(id);
      if (!p) return;
      const progress = store.getProgress(id);
      const voxels = p.buildVoxels(p.supportsRoseCustomizer ? { roseOverrides: progress.roseOverrides } : undefined);
      const f = buildFileText(p, voxels, store.rawById.get(id));
      downloadText(f.name, f.text);
    },
    [store]
  );

  /** A new pack, with this build in it if one is given. */
  const newPack = useCallback(
    (projectId?: string) => {
      const id = newPackId();
      const first = projectId ? store.getProject(projectId) : undefined;
      store.actions.savePack({
        id,
        title: first ? `${first.shortTitle} and friends` : 'New pack',
        tagline: '',
        items: first ? [{ key: newItemKey(), projectId: first.id, at: [0, 0, 0], turn: 0 }] : [],
      });
      go({ name: 'pack', packId: id });
    },
    [store, go]
  );

  const projectId = 'projectId' in route ? route.projectId : undefined;
  const pack = route.name === 'pack' ? store.getPack(route.packId) : undefined;
  const project = projectId ? store.getProject(projectId) : undefined;
  const isProjectRoute = route.name === 'build' || route.name === 'materials' || route.name === 'layers';
  const isAiRoute = route.name === 'ai';

  // A library pack (or one of its builds) is read from its file the first time it's opened.
  const libraryRef = route.name === 'pack' ? route.packId : projectId;
  const libraryState = store.libraryStatus(libraryRef);
  const { loadLibraryPack } = store;
  useEffect(() => {
    if (libraryState === 'loading' && libraryRef) loadLibraryPack(libraryRef);
  }, [libraryState, libraryRef, loadLibraryPack]);
  const waitingForLibrary = libraryState === 'loading';

  // Opening a build records it for "Continue building".
  const openProject = store.actions.openProject;
  useEffect(() => {
    if (project && isProjectRoute) openProject(project.id);
  }, [project?.id, isProjectRoute, openProject]); // eslint-disable-line react-hooks/exhaustive-deps

  // A link to a build or pack that no longer exists goes back to the library.
  useEffect(() => {
    if (waitingForLibrary) return;
    if ((isProjectRoute || isAiRoute) && !project) go({ name: 'library' }, { replace: true });
    if (route.name === 'pack' && !pack) go({ name: 'library' }, { replace: true });
  }, [isProjectRoute, isAiRoute, project, route.name, pack, go, waitingForLibrary]);

  const saveAndOpen = useCallback(
    (raw: SerializedCustomProject) => {
      store.actions.saveCustomProject(raw);
      go({ name: 'build', projectId: raw.id });
    },
    [store.actions, go]
  );

  let screen: React.ReactNode = null;
  if (waitingForLibrary) {
    screen = <LoadingScreen fullscreen />;
  } else if (project && isProjectRoute) {
    screen = (
      <ProjectScreens
        key={project.id}
        store={store}
        project={project}
        route={route.name as 'build' | 'materials' | 'layers'}
        pack={'packId' in route && route.packId ? store.getPack(route.packId) : undefined}
        go={go}
        theme={theme}
        viewport={viewport}
        sync={sync}
        onExport={() => exportProject(project.id)}
      />
    );
  } else if (route.name === 'pack' && pack) {
    screen = <PackScreen key={pack.id} store={store} pack={pack} go={go} phone={viewport === 'phone'} />;
  } else if (route.name === 'new') {
    screen = (
      <NewProjectScreen
        go={go}
        phone={viewport === 'phone'}
        onEntry={sync.onEntry}
        signedIn={!!sync.visitor?.signedIn}
        onCreated={(p) => {
          store.actions.saveCustomProject(p);
          go({ name: 'ai', projectId: p.id });
        }}
      />
    );
  } else if (route.name === 'ai' && project && store.rawById.get(project.id)?.ai) {
    screen = (
      <AiResultScreen
        raw={store.rawById.get(project.id) as AiProject}
        project={project}
        go={go}
        phone={viewport === 'phone'}
        onSave={(p) => store.actions.saveCustomProject(p)}
      />
    );
  } else if (route.name === 'import') {
    screen = (
      <ImportScreen
        go={go}
        initialFile={pendingFile}
        onConsumedFile={() => setPendingFile(null)}
        onCreate={(raw) => saveAndOpen({ ...raw, origin: 'import' })}
        onCreatePack={(builds, newPack) => {
          for (const b of builds) store.actions.saveCustomProject(b);
          store.actions.savePack(newPack);
          go({ name: 'pack', packId: newPack.id });
        }}
        phone={viewport === 'phone'}
      />
    );
  } else if (route.name === 'edit') {
    const raw = route.projectId ? store.rawById.get(route.projectId) : undefined;
    screen = (
      <EditorScreen
        key={route.projectId ?? 'new'}
        initial={raw}
        go={go}
        savedNote={sync.visitor?.signedIn ? 'Saved to your account' : 'Saved on this device'}
        onSave={(p) => store.actions.saveCustomProject({ ...p, origin: p.origin ?? 'editor' })}
        onExport={(p) => {
          const f = buildFileText(hydrateCustomProject(p, 0), undefined, p);
          downloadText(f.name, f.text);
        }}
      />
    );
  } else {
    screen = (
      <LibraryScreen
        store={store}
        go={go}
        theme={theme}
        onToggleTheme={toggleTheme}
        onExport={exportProject}
        onNewPack={newPack}
        onAddToPack={(packId, projectId) => {
          const pk = store.getPack(packId);
          const proj = store.getProject(projectId);
          if (!pk || !proj) return;
          const at = nextSpot(packMembers(packEntries(pk, store.getProject)), proj.buildVoxels());
          store.actions.updatePack(packId, (p) => ({ ...p, items: [...p.items, { key: newItemKey(), projectId, at, turn: 0 }] }));
          go({ name: 'pack', packId });
        }}
        phone={viewport === 'phone'}
        account={<AccountButton sync={sync} compact={viewport === 'phone'} />}
        onDropFile={(f) => {
          setPendingFile(f);
          go({ name: 'import' });
        }}
      />
    );
  }

  return (
    <ErrorBoundary fallbackTitle="Something went wrong">
      <Suspense fallback={<LoadingScreen fullscreen />}>{screen}</Suspense>
      <AiKeyDialog open={keyOpen} onClose={() => setKeyOpen(false)} />
    </ErrorBoundary>
  );
}

/** Build, Materials and Layer grid share one project top bar with tabs. */
const ProjectScreens: React.FC<{
  store: CubelightStore;
  project: BuildProject;
  route: 'build' | 'materials' | 'layers';
  /** Opened from this pack: the way back leads there. */
  pack?: SavedPack;
  go: (r: Route) => void;
  theme: Theme;
  viewport: 'phone' | 'tablet' | 'desktop';
  sync: EntrySyncState;
  onExport: () => void;
}> = ({ store, project, route, pack, go, theme, viewport, sync, onExport }) => {
  const ctx = useBuildContext(store, project);
  const origin = originOf(project, store.rawById.get(project.id));
  const crumbs = useMemo(
    () =>
      pack
        ? [
            { label: 'Library', onClick: () => go({ name: 'library' }) },
            { label: pack.title, onClick: () => go({ name: 'pack', packId: pack.id }) },
            { label: project.title },
          ]
        : [
            { label: origin === 'editor' || origin === 'ai' ? 'My manuals' : 'Library', onClick: () => go({ name: 'library' }) },
            { label: project.title },
          ],
    [origin, project.title, pack, go]
  );
  const back = () => (pack ? go({ name: 'pack', packId: pack.id }) : go({ name: 'library' }));
  const topBar = (right: React.ReactNode) => (
    <TopBar
      onHome={() => go({ name: 'library' })}
      crumbs={viewport === 'phone' ? [] : crumbs}
      middle={
        <Segmented
          className=""
          label="Views of this build"
          value={route}
          onChange={(v) => go({ name: v, projectId: project.id, packId: pack?.id })}
          options={[
            ['build', 'Build'],
            ['materials', 'Materials'],
            ['layers', viewport === 'phone' ? 'Layers' : 'Layer grid'],
          ]}
        />
      }
      right={right}
    />
  );

  if (route === 'build') {
    return (
      <BuildScreen
        store={store}
        ctx={ctx}
        theme={theme}
        layout={viewport}
        onBack={back}
        onExport={onExport}
        topBar={topBar}
        phoneLinkNote={
          !sync.onEntry
            ? 'Progress is kept in each browser on its own here.'
            : sync.visitor?.signedIn
              ? 'You’re signed in: sign in with the same Entry account on the phone and both stay on the same step.'
              : 'Sign in with Entry on both devices to keep them on the same step.'
        }
      />
    );
  }
  if (route === 'materials') return <MaterialsScreen store={store} ctx={ctx} topBar={topBar} phone={viewport === 'phone'} />;
  return <LayerGridScreen store={store} ctx={ctx} topBar={topBar} phone={viewport === 'phone'} />;
};
