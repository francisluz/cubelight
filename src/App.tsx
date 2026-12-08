import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoadingScreen } from './components/brand/LoadingScreen';
import { TopBar } from './components/shell/TopBar';
import { Segmented } from './components/ui';
import { exportProjectToJson } from './data/projects';
import { LibraryScreen } from './screens/LibraryScreen';
import { BuildScreen, useBuildContext } from './screens/BuildScreen';
import { useRoute, useViewport, type Route } from './state/router';
import { originOf, useCubelight, type CubelightStore } from './state/useCubelight';
import { useEntrySync, type EntrySyncState } from './state/entrySync';
import { AccountButton } from './components/shell/AccountButton';
import { AiKeyDialog } from './components/AiKey';
import { OPEN_KEY_DIALOG_EVENT } from './lib/ownKey';
import type { BuildProject, SerializedCustomProject } from './types/project';
import type { AiProject } from './lib/describe';

const MaterialsScreen = lazy(() => import('./screens/MaterialsScreen').then((m) => ({ default: m.MaterialsScreen })));
const LayerGridScreen = lazy(() => import('./screens/LayerGridScreen').then((m) => ({ default: m.LayerGridScreen })));
const ImportScreen = lazy(() => import('./screens/ImportScreen').then((m) => ({ default: m.ImportScreen })));
const NewProjectScreen = lazy(() => import('./screens/NewProjectScreen').then((m) => ({ default: m.NewProjectScreen })));
const AiResultScreen = lazy(() => import('./screens/AiResultScreen').then((m) => ({ default: m.AiResultScreen })));
const EditorScreen = lazy(() => import('./screens/EditorScreen').then((m) => ({ default: m.EditorScreen })));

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

export function downloadJson(name: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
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
      downloadJson(`${p.id}.cubelight.json`, exportProjectToJson(p, voxels));
    },
    [store]
  );

  const projectId = 'projectId' in route ? route.projectId : undefined;
  const project = projectId ? store.getProject(projectId) : undefined;
  const isProjectRoute = route.name === 'build' || route.name === 'materials' || route.name === 'layers';
  const isAiRoute = route.name === 'ai';

  // Opening a build records it for "Continue building".
  const openProject = store.actions.openProject;
  useEffect(() => {
    if (project && isProjectRoute) openProject(project.id);
  }, [project?.id, isProjectRoute, openProject]); // eslint-disable-line react-hooks/exhaustive-deps

  // A link to a build that no longer exists goes back to the library.
  useEffect(() => {
    if ((isProjectRoute || isAiRoute) && !project) go({ name: 'library' }, { replace: true });
  }, [isProjectRoute, isAiRoute, project, go]);

  const saveAndOpen = useCallback(
    (raw: SerializedCustomProject) => {
      store.actions.saveCustomProject(raw);
      go({ name: 'build', projectId: raw.id });
    },
    [store.actions, go]
  );

  let screen: React.ReactNode = null;
  if (project && isProjectRoute) {
    screen = (
      <ProjectScreens
        key={project.id}
        store={store}
        project={project}
        route={route.name as 'build' | 'materials' | 'layers'}
        go={go}
        theme={theme}
        viewport={viewport}
        sync={sync}
        onExport={() => exportProject(project.id)}
      />
    );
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
        onExport={(p) => downloadJson(`${p.id}.cubelight.json`, p)}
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
  go: (r: Route) => void;
  theme: Theme;
  viewport: 'phone' | 'tablet' | 'desktop';
  sync: EntrySyncState;
  onExport: () => void;
}> = ({ store, project, route, go, theme, viewport, sync, onExport }) => {
  const ctx = useBuildContext(store, project);
  const origin = originOf(project, store.rawById.get(project.id));
  const crumbs = useMemo(
    () => [
      { label: origin === 'editor' || origin === 'ai' ? 'My manuals' : 'Library', onClick: () => go({ name: 'library' }) },
      { label: project.title },
    ],
    [origin, project.title, go]
  );
  const topBar = (right: React.ReactNode) => (
    <TopBar
      onHome={() => go({ name: 'library' })}
      crumbs={viewport === 'phone' ? [] : crumbs}
      after={
        <Segmented
          className="ml-3"
          label="Views of this build"
          value={route}
          onChange={(v) => go({ name: v, projectId: project.id })}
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
        onBack={() => go({ name: 'library' })}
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
