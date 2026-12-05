<template>
  <div class="h-full">
    <div>
      <h1>{{ $t("exportPage.title") }}</h1>
      <span class="self-end text-dimmed text-balance"
        >{{ $t("exportPage.description") }}</span
      >
    </div>
    <div class="w-full h-0.5 bg-accented mt-12 mb-6" />

    <PageSection :title="$t('exportPage.project.title')" />

    <div class="flex flex-col gap-2 mt-4 w-[70%]">
      <i18n-t keypath="exportPage.project.download" tag="p">
        <template #folder>
          <span class="text-primary">{{ $t("exportPage.downloadsFolder") }}</span>
        </template>
      </i18n-t>
      <span class="text-dimmed text-sm"
        >{{ $t("exportPage.project.info") }}
        <i18n-t
          v-if="isNativeApp"
          keypath="exportPage.project.location"
          tag="span"
          class="text-dimmed text-sm">
          <template #path>
            <span class="text-primary text-sm">{{ currentProjectPath }}</span>
          </template>
        </i18n-t></span
      >

      <div class="flex flex-row gap-4 mt-8">
        <UButton
          color="primary"
          variant="solid"
          icon="material-symbols:download-sharp"
          class="w-fit"
          @click="exportProject"
          >{{ $t("exportPage.project.downloadButton") }}</UButton
        >
        <UButton
          v-if="isNativeApp"
          color="secondary"
          variant="soft"
          icon="material-symbols:folder-open-sharp"
          @click="openProjectInExplorer(currentProjectPath)"
          >{{ $t("exportPage.project.openLocation") }}</UButton
        >
      </div>
    </div>
    <PageSection :title="$t('exportPage.compile.title')" />

    <div class="flex flex-col gap-2 mt-4 w-[70%]">
      <i18n-t keypath="exportPage.compile.intro" tag="p">
        <template #package>
          <span class="text-primary">{{ $t("exportPage.compile.package") }}</span>
        </template>
      </i18n-t>
      <span class="text-dimmed text-sm"
        >{{ $t("exportPage.compile.info", { file: "main.json" }) }}</span
      >
      <i18n-t keypath="exportPage.compile.download" tag="p" class="mt-8">
        <template #folder>
          <span class="text-primary">{{ $t("exportPage.downloadsFolder") }}</span>
        </template>
      </i18n-t>
      <div class="flex flex-row gap-4">
        <UButton
          color="primary"
          variant="solid"
          icon="material-symbols:build-sharp"
          class="w-fit"
          @click="compileAndDownloadAll"
          >{{ $t("exportPage.compile.downloadAll") }}</UButton
        >
        <UButton
          @click="downloadCompiledProject"
          color="secondary"
          variant="soft"
          >{{ $t("exportPage.compile.onlyMain") }}</UButton
        >
        <UButton
          @click="downloadCompiledStories"
          color="secondary"
          variant="soft"
          >{{ $t("exportPage.compile.onlyStories") }}</UButton
        >
      </div>

      <i18n-t
        v-if="isNativeApp"
        keypath="exportPage.compile.build"
        tag="p"
        class="mt-8">
        <template #setting>
          <span class="text-primary">{{
            $t("settings.streamingAssetsPath.label")
          }}</span>
        </template>
      </i18n-t>
      <div v-if="isNativeApp" class="flex flex-row gap-4">
        <UButton
          color="primary"
          variant="solid"
          icon="material-symbols:construction"
          class="w-fit"
          @click="compileAndBuildAll"
          >{{ $t("exportPage.compile.buildAll") }}</UButton
        >
        <UButton @click="buildProject" color="secondary" variant="soft"
          >{{ $t("exportPage.compile.onlyMain") }}</UButton
        >
        <UButton @click="buildStories" color="secondary" variant="soft"
          >{{ $t("exportPage.compile.onlyStories") }}</UButton
        >
      </div>
    </div>
    <PageSection :title="$t('exportPage.translations.title')" />
    <div v-if="languages.length > 1" class="flex flex-col gap-2 mt-4 w-[70%]">
      <p>{{ $t("exportPage.translations.intro") }}</p>
      <div class="flex flex-row gap-4 mt-8">
        <UButton
          color="primary"
          variant="solid"
          icon="material-symbols:table-edit-sharp"
          class="w-fit"
          @click="exportTranslationsOpen = true"
          >{{ $t("exportPage.translations.export") }}</UButton
        >
        <UButton
          color="primary"
          variant="solid"
          icon="material-symbols:table-convert-sharp"
          class="w-fit"
          @click="importTranslationsOpen = true"
          >{{ $t("exportPage.translations.import") }}</UButton
        >
      </div>
    </div>
    <div
      v-else
      class="flex flex-col flex-1 self-center items-center justify-center text-muted">
      <UIcon name="mingcute:empty-box-fill" class="w-12 h-12" />
      <span
        >{{ $t("exportPage.translations.empty") }}</span
      >
    </div>
    <div class="h-12" />
  </div>
  <ExportTranslationsDialog v-model:open="exportTranslationsOpen" />
  <ImportTranslationsDialog v-model:open="importTranslationsOpen" />
</template>
<script setup lang="ts">
import { storeToRefs } from "pinia";
import { useProjectHandler } from "../composables/projectHandler";
import { useAppStore } from "../stores/app";
import { ref } from "vue";
import { useContentStore } from "../stores/content";
const {
  exportProject,
  downloadCompiledStories,
  downloadCompiledProject,
  buildProject,
  buildStories,
  openProjectInExplorer,
} = useProjectHandler();

const { isNativeApp, currentProjectPath } = storeToRefs(useAppStore());
const { languages } = storeToRefs(useContentStore());

function compileAndDownloadAll(): void {
  downloadCompiledProject();
  downloadCompiledStories();
}
function compileAndBuildAll(): void {
  buildProject();
  buildStories();
}

const exportTranslationsOpen = ref<boolean>(false);
const importTranslationsOpen = ref<boolean>(false);
</script>
