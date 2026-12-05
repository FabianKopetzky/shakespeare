<script setup lang="ts">
import { getCurrentWindow } from "@tauri-apps/api/window";
import { useAppStore } from "../stores/app";
import CreateFileDialog from "./forms/CreateFileDialog.vue";
import { computed, onMounted, ref } from "vue";
import ImportFileDialog from "./forms/ImportFileDialog.vue";
import { storeToRefs } from "pinia";
import {
  type ProjectFileEntry,
  useProjectHandler,
} from "../composables/projectHandler.ts";
import ExportTranslationsDialog from "./forms/ExportTranslationsDialog.vue";
import ImportTranslationsDialog from "./forms/ImportTranslationsDialog.vue";
import { useRouter } from "vue-router";
import { useContentStore } from "../stores/content.ts";
import { useI18n } from "vue-i18n";

const { t } = useI18n();

const app = useAppStore();
const { projectLoaded, isNativeApp } = storeToRefs(useAppStore());

const router = useRouter();

const appWindow = isNativeApp.value ? getCurrentWindow() : null;

const { languages } = storeToRefs(useContentStore());

const {
  exportProject,
  saveCurrentProject,
  downloadCompiledProject,
  downloadCompiledStories,
  getProjects,
  openProject,
  buildProject,
  buildStories,
} = useProjectHandler();

const projects = ref<ProjectFileEntry[]>([]);
const projectItems = computed(() => {
  return projects.value.map((p) => ({
    label: p.exists ? p.name : t("menu.missingProject", { project: p.name }),
    disabled: !p.exists,
    onSelect: async () => {
      if (await openProject(p.path)) router.push("/");
    },
  }));
});

async function regenerateProjectList(): Promise<void> {
  projects.value = await getProjects();
}

const fileItems = computed(() => [
  [
    { label: t("menu.file.newProject"), onSelect: () => (createDialogueOpen.value = true) },
    {
      label: t("menu.file.importProject"),
      onSelect: () => (importDialogueOpen.value = true),
    },
    {
      label: t("menu.file.openProject"),
      disabled: !projectItems.value || projectItems.value.length <= 0,
      children: projectItems.value,
    },
  ],
  [
    ...(projectLoaded.value
      ? [
          {
            label: t("menu.file.save"),
            disabled: !projectLoaded.value,
            onSelect: () => saveCurrentProject(app.currentProjectPath, true),
          },
        ]
      : []),
  ],
  [{ label: t("menu.file.quit"), onSelect: () => appWindow?.close() }],
]);

const languageItems = computed(() => [
  [
    {
      label: t("menu.translations.import"),
      onSelect: () => (importTranslationsOpen.value = true),
    },
    {
      label: t("menu.translations.export"),
      onSelect: () => (exportTranslationsOpen.value = true),
    },
  ],
]);

const compileItems = computed(() => [
  [
    { label: t("menu.export.downloadProject"), onSelect: () => exportProject() },
    {
      label: t("menu.export.compileDownload"),
      children: [
        {
          label: t("menu.export.all"),
          onSelect: () => {
            downloadCompiledProject();
            downloadCompiledStories();
          },
        },
        {
          label: t("menu.export.projectMain"),
          onSelect: () => downloadCompiledProject(),
        },
        {
          label: t("menu.export.stories"),
          onSelect: () => downloadCompiledStories(),
        },
      ],
    },
    {
      label: t("menu.export.compileBuild"),
      children: [
        {
          label: t("menu.export.all"),
          onSelect: () => {
            buildProject();
            buildStories();
          },
        },
        { label: t("menu.export.projectMain"), onSelect: () => buildProject() },
        { label: t("menu.export.stories"), onSelect: () => buildStories() },
      ],
    },
  ],
]);

const menus = computed(() => [
  {
    id: "file",
    title: t("menu.file.title"),
    items: fileItems.value,
  },
  ...(projectLoaded.value
    ? [
        ...(languages.value.length > 1
          ? [
              {
                id: "translations",
                title: t("menu.translations.title"),
                items: languageItems.value,
              },
            ]
          : []),
        {
          id: "export",
          title: t("menu.export.title"),
          items: compileItems.value,
        },
      ]
    : []),
]);

function minimize() {
  appWindow?.minimize();
}

async function toggleMaximize() {
  await appWindow?.toggleMaximize();
}

function close() {
  appWindow?.close();
}

const createDialogueOpen = ref<boolean>(false);
const importDialogueOpen = ref<boolean>(false);
const exportTranslationsOpen = ref<boolean>(false);
const importTranslationsOpen = ref<boolean>(false);

onMounted(() => {
  regenerateProjectList();
});
</script>

<template>
  <div
    data-tauri-drag-region
    class="flex h-8 items-center bg-muted border-b border-default select-none">
    <div class="flex items-center gap-0.5 pl-2">
      <img src="/sp_gradient.png" alt="" class="w-6 h-6 mr-1.5" />

      <UDropdownMenu
        v-for="menu in menus"
        variant="soft"
        :content="{ sideOffset: 0 }"
        :items="menu.items"
        @update:open="
          (open: boolean) => {
            if (open && menu.id === 'file') regenerateProjectList();
          }
        ">
        <UButton
          :label="menu.title"
          variant="ghost"
          color="neutral"
          size="sm"
          class="rounded-none h-8" />
      </UDropdownMenu>
    </div>

    <div
      data-tauri-drag-region
      class="flex-1 text-center text-s text-muted pointer-events-none"
      @dblclick="toggleMaximize">
      Shakespeare
    </div>

    <div class="flex h-full">
      <button
        class="flex items-center justify-center w-11.5 h-full hover:bg-elevated"
        @click="minimize">
        <UIcon name="i-lucide-minus" class="w-4 h-4" />
      </button>
      <button
        class="flex items-center justify-center w-11.5 h-full hover:bg-elevated"
        @click="toggleMaximize">
        <UIcon name="i-lucide-square" class="w-3.5 h-3.5" />
      </button>
      <button
        class="flex items-center justify-center w-11.5 h-full hover:bg-red-600 hover:text-white"
        @click="close">
        <UIcon name="i-lucide-x" class="w-4 h-4" />
      </button>
    </div>
  </div>
  <CreateFileDialog v-model:open="createDialogueOpen" />
  <ImportFileDialog v-model:open="importDialogueOpen" />
  <ExportTranslationsDialog v-model:open="exportTranslationsOpen" />
  <ImportTranslationsDialog v-model:open="importTranslationsOpen" />
</template>
