import { useAppStore } from "../stores/app";
import { useContentStore } from "../stores/content";
import { useCompiler } from "./compiler";
import { useWidget } from "./widget";

import { appDataDir, dirname, join } from "@tauri-apps/api/path";
import { exists, mkdir, readTextFile, remove, rename, writeTextFile } from "@tauri-apps/plugin-fs";

import { isValidProject } from "./projectValidator";
import { invoke } from "@tauri-apps/api/core";
import defaultSettings from "../utils/settings";
import { revealItemInDir } from "@tauri-apps/plugin-opener";
import { applyEditorLanguage, t } from "../i18n";

export const SHAKESPEARE_VERSION: string = __APP_VERSION__;
export interface ProjectFileEntry {
    name: string,
    path: string,
    exists: boolean
}

interface ProjectReference {
    name: string,
    path: string,
    unityStreamingAssetsPath?: string
}
interface ProjectMeta {
    /** editor UI language, local to this machine */
    editorLanguage?: string,
    projects: ProjectReference[]
}

/** web fallback for the editor language, since the web app has no project_meta.json */
const EDITOR_LANGUAGE_STORAGE_KEY = 'shakespeare.editorLanguage';

const PROJECT_META_FILE = 'project_meta.json';

function normalizePath(path: string): string {
    return path.replace(/\\/g, '/').toLowerCase();
}
function isSamePath(a: string, b: string): boolean {
    return normalizePath(a) === normalizePath(b);
}

export function useProjectHandler() {
    const contentStore = useContentStore();
    const appStore = useAppStore();
    const compiler = useCompiler();

    const { displayError, displaySuccess } = useWidget();

    //* UTILS
    async function getProjectMetaPath(): Promise<string> {
        const base = await appDataDir();
        if(!await exists(base)) {
            await mkdir(base, { recursive: true });
        }
        return await join(base, PROJECT_META_FILE);
    }
    async function getProjectPath(directory: string, projectName: string): Promise<string> {
        if(!appStore.isNativeApp) return '';
        return await join(directory, `${projectName}.json`);
    }
    async function getUnityStoryPath(): Promise<string> {
        if(!appStore.unityStreamingAssetsPath || appStore.unityStreamingAssetsPath.length <= 0) return '';
        const base = await getUnityProjectPath();
        try {
            return await invoke<string>('resolve_project_path', { base: base, subfolder: 'Stories'});
        } catch(err) {
            console.error('Error resolving unity project path:', err);
            return '';
        }
    }
    async function getUnityProjectPath(): Promise<string> {
        if(!appStore.unityStreamingAssetsPath || appStore.unityStreamingAssetsPath.length <= 0) return '';
        
        try {
            return await invoke<string>('resolve_project_path', { base: appStore.unityStreamingAssetsPath, subfolder: 'Shakespeare'});
        } catch(err) {
            console.error('Error resolving unity project path:', err);
            return '';
        }
    }
    async function fileExists(path: string): Promise<boolean> {
        if(!appStore.isNativeApp) return false;
        return await exists(path);
    }
    async function writeJson(content: string, path: string) {
        if(!appStore.isNativeApp) return;
        await writeTextFile(path, content);
    }

    async function readProjectMeta(): Promise<ProjectMeta> {
        const path = await getProjectMetaPath();
        if(!await exists(path)) return { projects: [] };

        try {
            const data = JSON.parse(await readTextFile(path));
            const projects: ProjectReference[] = Array.isArray(data?.projects)
                ? data.projects.filter((p: any) => typeof p?.path === 'string' && p.path.length > 0)
                    .map((p: any) => ({
                        name: typeof p.name === 'string' ? p.name : '',
                        path: p.path,
                        unityStreamingAssetsPath: typeof p.unityStreamingAssetsPath === 'string' ? p.unityStreamingAssetsPath : ''
                    }))
                : [];
            const editorLanguage = typeof data?.editorLanguage === 'string' ? data.editorLanguage : undefined;
            return { editorLanguage, projects };
        } catch(err) {
            console.error('Failed to read project meta file:', err);
            return { projects: [] };
        }
    }
    async function writeProjectMeta(meta: ProjectMeta): Promise<void> {
        const path = await getProjectMetaPath();
        await writeTextFile(path, JSON.stringify(meta, null, 2));
    }
    /** Adds a reference or updates the name of an existing one */
    async function addProjectReference(name: string, path: string): Promise<void> {
        const meta = await readProjectMeta();
        const existing = meta.projects.find(p => isSamePath(p.path, path));
        if(existing) {
            existing.name = name;
        } else {
            meta.projects.push({ name, path });
        }
        await writeProjectMeta(meta);
    }
    async function updateProjectReference(oldPath: string, newPath: string, name: string): Promise<void> {
        const meta = await readProjectMeta();
        const old = meta.projects.find(p => isSamePath(p.path, oldPath));
        meta.projects = meta.projects.filter(p => !isSamePath(p.path, oldPath) && !isSamePath(p.path, newPath));
        meta.projects.push({ name, path: newPath, unityStreamingAssetsPath: old?.unityStreamingAssetsPath ?? '' });
        await writeProjectMeta(meta);
    }
    async function removeProjectReference(path: string): Promise<void> {
        const meta = await readProjectMeta();
        meta.projects = meta.projects.filter(p => !isSamePath(p.path, path));
        await writeProjectMeta(meta);
    }

    //* EDITOR LANGUAGE (local: project_meta.json in the native app, localStorage on the web)
    /** Loads the saved editor language and applies it. Defaults to English. */
    async function loadEditorLanguage(): Promise<void> {
        let code: string | undefined | null;
        try {
            code = appStore.isNativeApp
                ? (await readProjectMeta()).editorLanguage
                : localStorage.getItem(EDITOR_LANGUAGE_STORAGE_KEY);
        } catch(err) {
            console.error('Failed to load editor language:', err);
        }
        appStore.editorLanguage = applyEditorLanguage(code);
    }
    async function setEditorLanguage(code: string): Promise<boolean> {
        const resolved = applyEditorLanguage(code);
        appStore.editorLanguage = resolved;

        try {
            if(appStore.isNativeApp) {
                const meta = await readProjectMeta();
                meta.editorLanguage = resolved;
                await writeProjectMeta(meta);
            } else {
                localStorage.setItem(EDITOR_LANGUAGE_STORAGE_KEY, resolved);
            }
            return true;
        } catch(err) {
            console.error('Failed to save editor language:', err);
            displayError(t('messages.editorLanguageSaveFailed', { error: String(err) }));
            return false;
        }
    }

    /** Loads the local settings of a referenced project into the app store */
    async function loadLocalProjectSettings(path: string): Promise<void> {
        const meta = await readProjectMeta();
        const reference = meta.projects.find(p => isSamePath(p.path, path));
        appStore.unityStreamingAssetsPath = reference?.unityStreamingAssetsPath ?? '';
    }
    /** Sets the local StreamingAssets path of the current project. Only affects this machine. (native only) */
    async function setUnityStreamingAssetsPath(value: string): Promise<boolean> {
        if(!appStore.isNativeApp || !appStore.currentProjectPath) return false;

        try {
            const meta = await readProjectMeta();
            let reference = meta.projects.find(p => isSamePath(p.path, appStore.currentProjectPath));
            if(!reference) {
                reference = { name: contentStore.projectTitle, path: appStore.currentProjectPath };
                meta.projects.push(reference);
            }
            reference.unityStreamingAssetsPath = value;
            await writeProjectMeta(meta);

            appStore.unityStreamingAssetsPath = value;
            return true;
        } catch(err) {
            console.error('Failed to save StreamingAssets path:', err);
            displayError(t('messages.streamingAssetsPathSaveFailed', { error: String(err) }));
            return false;
        }
    }

    async function getProjects(): Promise<ProjectFileEntry[]> {
        if(!appStore.isNativeApp) return [];
        const meta = await readProjectMeta();

        return await Promise.all(meta.projects.map(async (p) => {
            let fileExists = false;
            try {
                fileExists = await exists(p.path);
            } catch(err) {
                console.error(`Could not check project path ${p.path}:`, err);
            }
            return { name: p.name, path: p.path, exists: fileExists };
        }));
    }

    async function removeOldProjectFileIfExistsUnity(): Promise<void> {
        if(!appStore.isNativeApp) return;

        const projectDir = await getUnityProjectPath();
        if(!projectDir || projectDir.length <= 0) return;

        await invoke("clear_json_files", { projectDir: projectDir });
    }
    async function removeOldStoryFilesIfExistUnity(): Promise<void> {
        if(!appStore.isNativeApp) return;

        const storyDir = await getUnityStoryPath();
        if(!storyDir || storyDir.length <= 0) return;

        await invoke("clear_json_files", {  projectDir: storyDir });
    }

    function loadProjectDataToStore(project: any, fallbackTitle: string, fallbackAuthor: string): boolean {
        try {
            if (!project) {
                // reset properties
                contentStore.projectTitle = fallbackTitle;
                contentStore.projectAuthor = fallbackAuthor;

                contentStore.settings = structuredClone(defaultSettings);
                contentStore.meta = {
                    createdAt: new Date(Date.now()).toLocaleDateString(),
                    lastEdited: new Date(Date.now()).toLocaleDateString(),
                    version: SHAKESPEARE_VERSION
                };

                contentStore.dialogues = [];
                contentStore.stories = [];
                contentStore.storyNodes = {};

                contentStore.languages = [{ code: 'default', display: 'English', icon: 'flagpack:gb-ukm', isDefault: true }];
                contentStore.textColors = [];
                contentStore.storyVariables = [];
                contentStore.customFields = [];
                contentStore.events = [];
                contentStore.computedProperties = [];

                appStore.projectLoaded = true;
                return true;
            }

            if (!isValidProject(project)) {
                appStore.projectLoaded = false;
                return false;
            }

            // import data
            contentStore.projectTitle = project.projectTitle ?? fallbackTitle;
            contentStore.projectAuthor = project.projectAuthor ?? fallbackAuthor;

            contentStore.settings = project.settings ?? structuredClone(defaultSettings);
            // the StreamingAssets path is a local setting (project_meta.json), keep it out of the shared file
            delete (contentStore.settings as any).unityStreamingAssetsPath;
            contentStore.meta = project.meta ?? {
                createdAt: new Date(Date.now()).toLocaleDateString(),
                lastEdited: new Date(Date.now()).toLocaleDateString(),
                version: SHAKESPEARE_VERSION
            };

            contentStore.dialogues = project.dialogues ?? [];
            contentStore.stories = project.stories ?? [];
            contentStore.storyNodes = project.storyNodes ?? {};

            contentStore.textColors = project.colors ?? [];
            contentStore.languages = project.languages ?? [];
            contentStore.storyVariables = project.storyVariables ?? [];
            contentStore.customFields = project.customFields ?? [];
            contentStore.events = project.events ?? [];
            contentStore.computedProperties = project.computedProperties ?? [];

            appStore.projectLoaded = true;
            return true;
        } catch (err) {
            console.error('Failed to load project data:', err);
            appStore.projectLoaded = false;
            return false;
        }
    }

    function unloadProject(): void {
        // reuse the reset logic, then mark the app as having no project open
        loadProjectDataToStore(null, '', '');
        appStore.projectLoaded = false;
        appStore.currentProjectPath = '';
        appStore.unityStreamingAssetsPath = '';
    }

    //* PROJECT HANDLING
    function downloadFile(content: string, type: 'application/json' | 'text/csv', fileName: string): void {
        const blob = new Blob([content], { type: type });
        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");
        link.href = url;
        link.download = fileName;

        document.body.appendChild(link);
        link.click();

        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }

    function exportProject(): void {
        const data = compiler.getProjectData();
        const json = JSON.stringify(data);
        downloadFile(json, 'application/json', `${contentStore.projectTitle || "project"}.json`);

        displaySuccess(t('messages.projectExported', { project: contentStore.projectTitle }));
    }
    /**
     * Imports a project. In the native app the file stays where it is and is only referenced by its path.
     * @param path path of the imported file (native only)
     */
    async function importProject(project: any, path?: string): Promise<boolean> {
        if(appStore.isNativeApp && (!path || path.length <= 0)) {
            displayError(t('messages.importNoPath'));
            return false;
        }

        const res = loadProjectDataToStore(project, 'My project', 'Default author');
        if(!res) {
            displayError(t('messages.projectParseFailed'));
            return false;
        }

        if(appStore.isNativeApp && path) {
            appStore.currentProjectPath = path;
            try {
                await addProjectReference(contentStore.projectTitle, path);
                await loadLocalProjectSettings(path);
            } catch(err) {
                console.error('Failed to add project reference:', err);
                displayError(t('messages.projectReferenceAddFailed', { error: String(err) }));
            }
        }
        return true;
    }
    /**
     * Creates a new project.
     * @param directory folder the project file is saved to (native only)
     */
    async function createProject(title: string, author: string, directory?: string): Promise<boolean> {
        let path = '';

        if(appStore.isNativeApp) {
            if(!directory || directory.length <= 0) {
                displayError(t('messages.chooseDirectory'));
                return false;
            }
            if(!await fileExists(directory)) {
                displayError(t('messages.directoryMissing', { directory }));
                return false;
            }

            path = await getProjectPath(directory, title);
            if(await fileExists(path)) {
                displayError(t('messages.projectFileExists', { file: `${title}.json`, path }));
                return false;
            }
        }

        const res = loadProjectDataToStore(null, title, author);
        if(!res) {
            displayError(t('messages.projectCreateFailed', { project: title }));
            return false;
        }

        if(appStore.isNativeApp) {
            // also directly create the file and reference it
            appStore.currentProjectPath = path;
            appStore.unityStreamingAssetsPath = '';
            if(!await saveCurrentProject(path)) return false;
            await addProjectReference(title, path);
        }

        return true;
    }
    async function renameCurrentProject(newTitle: string, newAuthor: string): Promise<boolean> {
        if(!appStore.projectLoaded) {
            displayError(t('messages.renameNoProject'));
            return false;
        }

        const oldTitle = contentStore.projectTitle;
        const oldAuthor = contentStore.projectAuthor;

        if(!appStore.isNativeApp) {
            contentStore.projectTitle = newTitle;
            contentStore.projectAuthor = newAuthor;
            displaySuccess(t('messages.projectRenamed', { project: newTitle }));
            return true;
        }

        const oldPath = appStore.currentProjectPath;
        let renamedOnDisk = false;
        let newPath = oldPath;

        try {
            // rename the file in place, keeping it in its current directory
            newPath = await getProjectPath(await dirname(oldPath), newTitle);

            if(newPath !== oldPath) {
                // a case-only rename points to the same file, which then "exists" already
                if(!isSamePath(newPath, oldPath) && await fileExists(newPath)) {
                    displayError(t('messages.renameFileExists', { file: `${newTitle}.json`, path: newPath }));
                    return false;
                }

                if(oldPath && await fileExists(oldPath)) {
                    await rename(oldPath, newPath);
                    renamedOnDisk = true;
                }
            }

            contentStore.projectTitle = newTitle;
            contentStore.projectAuthor = newAuthor;
            appStore.currentProjectPath = newPath;

           
            if(!await saveCurrentProject(newPath)) {
                throw new Error(t('messages.projectWriteFailed'));
            }
            await updateProjectReference(oldPath, newPath, newTitle);

            displaySuccess(t('messages.projectRenamed', { project: newTitle }));
            return true;
        } catch(err) {
            console.error('Failed to rename project:', err);

            
            contentStore.projectTitle = oldTitle;
            contentStore.projectAuthor = oldAuthor;
            appStore.currentProjectPath = oldPath;

            if(renamedOnDisk) {
                try {
                    await rename(newPath, oldPath);
                } catch(rollbackErr) {
                    console.error('Failed to roll back project file rename:', rollbackErr);
                }
            }

            displayError(t('messages.projectRenameFailed', { project: oldTitle, error: String(err) }));
            return false;
        }
    }
    async function openProjectInExplorer(path: string): Promise<boolean> {
        if(!appStore.isNativeApp) return false;
 
        if(!path || path.length <= 0) {
            displayError(t('messages.openLocationNoProject'));
            return false;
        }
 
        try {
            if(!await fileExists(path)) {
                displayError(t('messages.openLocationMissing', { path }));
                return false;
            }
 
            await revealItemInDir(path);
            return true;
        } catch(err) {
            console.error('Failed to reveal project in explorer:', err);
            displayError(t('messages.openLocationFailed', { error: String(err) }));
            return false;
        }
    }

    /**
     * Deletes a project. In the native app this removes the file from disk and its reference from the project list.
     * In the web app this only unloads the current project.
     */
    async function deleteProject(path: string): Promise<boolean> {
        const projectName = contentStore.projectTitle;

        if(!appStore.isNativeApp) {
            if(!appStore.projectLoaded) {
                displayError(t('messages.deleteNoProject'));
                return false;
            }

            unloadProject();
            displaySuccess(t('messages.projectRemovedFromEditor', { project: projectName }));
            return true;
        }

        try {
            if(await fileExists(path)) {
                await remove(path);
            }
            await removeProjectReference(path);

            if(isSamePath(appStore.currentProjectPath, path)) {
                unloadProject();
            }

            displaySuccess(t('messages.projectFileDeleted', { path }));
            return true;
        } catch(err) {
            console.error('Failed to delete project:', err);
            displayError(t('messages.projectFileDeleteFailed', { path, error: String(err) }));
            return false;
        }
    }
    /** Removes a project from the project list. The file itself stays untouched. (native only) */
    async function removeProjectFromList(path: string): Promise<boolean> {
        if(!appStore.isNativeApp) return false;

        try {
            await removeProjectReference(path);
            displaySuccess(t('messages.projectRemovedFromList', { path }));
            return true;
        } catch(err) {
            console.error('Failed to remove project reference:', err);
            displayError(t('messages.projectRemoveFromListFailed', { path, error: String(err) }));
            return false;
        }
    }
    async function openProject(path: string): Promise<boolean> {
        if(!appStore.isNativeApp) return false;
        try {
            if(!await fileExists(path)) {
                displayError(t('messages.openProjectMissing', { path }));
                return false;
            }

            const json = await readTextFile(path);
            const data = JSON.parse(json);

            const res = loadProjectDataToStore(data, 'My project', 'Default author');
            if(!res) {
                displayError(t('messages.projectParseFailed'));
                return false;
            }

            displaySuccess(t('messages.projectOpened', { project: data.projectTitle }));
            appStore.currentProjectPath = path;

            // keep the listed name in sync with the file
            await addProjectReference(contentStore.projectTitle, path);
            await loadLocalProjectSettings(path);
            return true;
        } catch(err) {
            displayError(t('messages.projectLoadFailed', { path, error: String(err) }));
            return false;
        }
    }
    async function saveCurrentProject(path: string, logSuccess: boolean = false): Promise<boolean> {
        if(!appStore.isNativeApp) return false;
        if(!appStore.projectLoaded) return false;

        if(!path || path.length <= 0) {
            displayError(t('messages.saveInvalidPath', { path }));
            return false;
        }

        const data = compiler.getProjectData();
        const json = JSON.stringify(data);
        await writeJson(json, path);

        if(logSuccess) {
            displaySuccess(t('messages.projectSaved', { path }));
        }

        return true;
    }

    //* DOWNLOAD HANDLING
    function downloadCompiledProject(): void {
        const data = compiler.compileProjectMain();
        const json = JSON.stringify(data);
        downloadFile(json, 'application/json', 'main.json');
        
        displaySuccess(t('messages.mainCompiled', { project: contentStore.projectTitle }));
    }
    function downloadCompiledStories(): void {
        const data = compiler.compileStories();

        for(const key of Object.keys(data)) {
            const value = data[key];
            const json = JSON.stringify(value);
            downloadFile(json, 'application/json', `${key}.json`);
        }
        displaySuccess(t('messages.storiesCompiled', { project: contentStore.projectTitle }));
    }

    //* BUILD HANDLING

    async function buildProject(): Promise<boolean> {
        if(!appStore.isNativeApp) return false;
        
        const path: string = await getUnityProjectPath();
        if(!path || path.length <= 0) {
            displayError(t('messages.buildProjectInvalidPath', { path }));
            return false;
        }

        await removeOldProjectFileIfExistsUnity();
        const data = compiler.compileProjectMain();
        const json = JSON.stringify(data);

        await invoke("write_json_to_project", { projectPath:  path, relativeFile: 'main.json', contents: json});

        displaySuccess(t('messages.mainBuilt', { project: contentStore.projectTitle, path }));

        return true;
    }
    async function buildStories(): Promise<boolean> {
        if(!appStore.isNativeApp) return false;

        const path: string = await getUnityStoryPath();
        if(!path || path.length <= 0) {
            displayError(t('messages.buildStoriesInvalidPath', { path }));
            return false;
        }

        await removeOldStoryFilesIfExistUnity();
        const data = compiler.compileStories();
        
        for(const key of Object.keys(data)) {
            const value = data[key];
            const json = JSON.stringify(value);
            
            await invoke("write_json_to_project", { projectPath:  path, relativeFile: `${key}.json`, contents: json});
        }
        displaySuccess(t('messages.storiesBuilt', { project: contentStore.projectTitle, path }));

        return true;
    }


    return {
        exportProject,
        importProject,
        createProject,
        renameCurrentProject,
        deleteProject,
        removeProjectFromList,
        setUnityStreamingAssetsPath,
        loadEditorLanguage,
        setEditorLanguage,
        saveCurrentProject,
        openProjectInExplorer,
        unloadProject,
        getProjects,
        openProject,
        downloadCompiledProject,
        downloadCompiledStories,
        buildProject,
        buildStories,
        downloadFile
    }
}