<template>
  <div class="h-full">
    <div class="flex flex-row justify-between items-start">
      <div>
        <h1>{{ t("settings.title") }}</h1>
        <div class="w-[75%] max-lg:max-w-150">
          <span class="self-end text-dimmed text-balance">{{
            t("settings.description")
          }}</span>
        </div>
      </div>
      <UButton
        icon="material-symbols:reset-wrench-sharp"
        class="text-nowrap"
        @click="resetConfirmOpen = true"
        >{{ t("settings.reset") }}</UButton
      >
      <ConfirmDialog
        v-model:open="resetConfirmOpen"
        :title="t('settings.resetConfirm.title')"
        :description="t('settings.resetConfirm.description')"
        @confirm="resetSettings()" />
    </div>
    <div class="w-full h-0.5 bg-accented mt-12 mb-6" />

    <PageSection :title="t('settings.sections.unity')" />

    <div class="flex flex-col gap-2 w-[50%]">
      <UFormField
        class="w-full"
        :label="t('settings.streamingAssetsPath.label')">
        <div class="flex flex-row items-center gap-4">
          <UInput
            :disabled="!isNativeApp"
            class="w-full"
            v-model="streamingAssetsPath"
            @change="saveStreamingAssetsPath" />
          <Help
            :title="t('settings.streamingAssetsPath.helpTitle')"
            :messageHtml="t('settings.streamingAssetsPath.help')" />
        </div>
      </UFormField>
      <div class="flex flex-row items-center justify-between gap-4 w-full">
        <UCheckbox
          size="xl"
          :label="t('settings.compileTextColors.label')"
          v-model="settings.compileTextColors" />
        <Help
          :title="t('settings.compileTextColors.label')"
          :messageHtml="t('settings.compileTextColors.help')" />
      </div>
    </div>

    <PageSection :title="t('settings.sections.editor')" />

    <div class="flex flex-col gap-2 w-[50%] mt-4">
      <!-- COMING IN NEW VERSION -->
      <!-- <div class="flex flex-row items-center justify-between gap-4 w-full">
        <UCheckbox
          size="xl"
          label="Warn before discarding editor changes"
          v-model="settings.warnBeforeDiscarding" />
      </div> -->
      <div class="flex flex-row items-center justify-between gap-4 w-full">
        <UCheckbox
          :disabled="!isNativeApp"
          size="xl"
          :label="t('settings.autoSave.label')"
          v-model="settings.autoSaveProject" />
        <Help
          :title="t('settings.autoSave.helpTitle')"
          :messageHtml="t('settings.autoSave.help')" />
      </div>
      <div
        v-if="settings.autoSaveProject"
        class="flex flex-row items-center justify-between gap-4 w-full">
        <UCheckbox
          :disabled="!isNativeApp"
          size="xl"
          :label="t('settings.showAutoSaveMessages')"
          v-model="settings.showAutoSaveMessages" />
      </div>
      <!-- COMING IN NEW VERSION -->
      <!-- <div class="flex flex-row items-center justify-between gap-4 w-full">
        <UCheckbox
          :disabled="!isNativeApp"
          size="xl"
          label="Warn before quitting app"
          v-model="settings.warnBeforeClosing" />
      </div> -->
      <div class="flex flex-row items-center justify-between gap-4 w-full">
        <UCheckbox
          size="xl"
          :label="t('settings.showMissingTranslations')"
          v-model="settings.showMissingTranslations" />
      </div>
      <UFormField
        class="w-full mt-4"
        :label="t('settings.editorLanguage.label')">
        <div class="flex flex-row items-center gap-4">
          <USelect
            class="w-full"
            :items="editorLanguageItems"
            :icon="selectedEditorLanguageIcon"
            :model-value="editorLanguage"
            @update:model-value="onEditorLanguageChange" />
          <Help
            :title="t('settings.editorLanguage.label')"
            :messageHtml="t('settings.editorLanguage.help')" />
        </div>
      </UFormField>
    </div>

    <PageSection :title="t('settings.sections.appearance')" />

    <div class="flex flex-col gap-2 w-[50%]">
      <UFormField class="w-full" :label="t('settings.storyGraph.pattern')">
        <USelect
          class="w-full"
          :items="[
            {
              value: 'lines',
              label: t('settings.storyGraph.lines'),
              icon: 'material-symbols:table-rows-narrow-sharp',
            },
            {
              value: 'dots',
              label: t('settings.storyGraph.dots'),
              icon: 'material-symbols:more-horiz',
            },
          ]"
          v-model="settings.storyGraphPattern" />
      </UFormField>
      <UFormField
        v-show="settings.storyGraphPattern === 'dots'"
        class="w-full mt-2"
        :label="t('settings.storyGraph.dotSize')">
        <div class="flex flex-row justify-start items-center gap-4">
          <span class="w-9">{{ settings.storyGraphPatternSize }}</span>
          <USlider
            :min="1"
            :max="8"
            :step="0.2"
            v-model="settings.storyGraphPatternSize" />
        </div>
      </UFormField>
      <UFormField
        v-show="settings.storyGraphPattern === 'lines'"
        class="w-full mt-2"
        :label="t('settings.storyGraph.lineGap')">
        <div class="flex flex-row justify-start items-center gap-4">
          <span class="w-9">{{ settings.storyGraphPatternGap }}</span>
          <USlider
            :min="20"
            :max="120"
            :step="1"
            v-model="settings.storyGraphPatternGap" />
        </div>
      </UFormField>
    </div>
    <div class="h-12" />
  </div>
</template>
<script setup lang="ts">
import { storeToRefs } from "pinia";
import { useContentStore } from "../stores/content";
import defaultSettings from "../utils/settings";
import ConfirmDialog from "../components/forms/ConfirmDialog.vue";
import { computed, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import editorLanguages from "../utils/editorLanguages";
import { availableEditorLanguages } from "../i18n";
import PageSection from "../components/widget/PageSection.vue";
import { useAppStore } from "../stores/app.ts";
import { useProjectHandler } from "../composables/projectHandler.ts";

const { settings } = storeToRefs(useContentStore());
const { isNativeApp, unityStreamingAssetsPath, editorLanguage } =
  storeToRefs(useAppStore());
const { setUnityStreamingAssetsPath, setEditorLanguage } = useProjectHandler();
const { t } = useI18n();

// only offer languages that have a translation file
const editorLanguageItems = computed(() =>
  editorLanguages
    .filter((l) => availableEditorLanguages.includes(l.code))
    .map((l) => ({ value: l.code, label: l.label, icon: l.icon })),
);
const selectedEditorLanguageIcon = computed(
  () => editorLanguages.find((l) => l.code === editorLanguage.value)?.icon,
);
async function onEditorLanguageChange(code: string): Promise<void> {
  if (code === editorLanguage.value) return;
  await setEditorLanguage(code);
}
const resetConfirmOpen = ref<boolean>(false);

const streamingAssetsPath = ref<string>(unityStreamingAssetsPath.value);
watch(unityStreamingAssetsPath, (value) => (streamingAssetsPath.value = value));

async function saveStreamingAssetsPath(): Promise<void> {
  const value = streamingAssetsPath.value.trim();
  if (value === unityStreamingAssetsPath.value) return;
  if (!(await setUnityStreamingAssetsPath(value))) {
    streamingAssetsPath.value = unityStreamingAssetsPath.value;
  }
}

function resetSettings(): void {
  settings.value = { ...defaultSettings };
}
</script>
