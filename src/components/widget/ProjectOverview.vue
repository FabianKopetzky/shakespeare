<template>
  <div class="w-full h-full">
    <div class="flex flex-row justify-between items-start">
      <div>
        <p class="text-muted -mb-2">{{ greetingMessage }}</p>
        <h1>{{ projectTitle }}</h1>
        <div class="max-w-200">
          <span class="self-end text-dimmed text-balance"
            >{{
              t("overview.meta", {
                created: meta?.createdAt ?? "",
                edited: meta?.lastEdited ?? "",
                version: meta?.version ?? "",
              })
            }}</span
          >
        </div>
      </div>
      <div class="flex flex-row-reverse items-start justify-end gap-2">
        <UButton @click="showExitConfirm = true" color="primary" variant="solid"
          >{{ t("overview.exitProject") }}</UButton
        >
        <UButton
          v-if="isNativeApp"
          @click="openProjectInExplorer(currentProjectPath)"
          color="secondary"
          variant="soft"
          >{{ t("overview.openLocation") }}</UButton
        >
      </div>
    </div>
    <div class="w-full h-0.5 bg-accented mt-12 mb-6" />

    <PageSection :title="t('overview.statistics')" />
    <div class="flex flex-row items-start justify-start gap-4 flex-wrap">
      <StatsCard
        icon="material-symbols:forum-sharp"
        :title="t('overview.stats.dialogues')"
        :count="dialogues.length" />
      <StatsCard
        icon="material-symbols:import-contacts-sharp"
        :title="t('overview.stats.stories')"
        :count="stories.length" />
      <StatsCard
        icon="material-symbols:web-asset-sharp"
        :title="t('overview.stats.nodes')"
        :count="Object.keys(storyNodes).length" />
    </div>
    <div class="mt-4 flex flex-row items-start justify-start gap-4 flex-wrap">
      <StatsCard
        icon="material-symbols:translate"
        :title="t('overview.stats.languages')"
        :count="languages.length" />
      <StatsCard
        icon="material-symbols:code-xml-sharp"
        :title="t('overview.stats.variables')"
        :count="storyVariables.length" />
      <StatsCard
        icon="material-symbols:colors-sharp"
        :title="t('overview.stats.textColors')"
        :count="textColors.length" />
      <StatsCard
        icon="ic:sharp-electric-bolt"
        :title="t('overview.stats.events')"
        :count="events.length" />
      <StatsCard
        icon="material-symbols:functions"
        :title="t('overview.stats.computed')"
        :count="computedProperties.length" />
      <StatsCard
        icon="mdi:database-plus"
        :title="t('overview.stats.extensions')"
        :count="customFields.length" />
    </div>
    <PageSection :title="t('overview.projectManagement')" />
    <i18n-t keypath="overview.getStarted" tag="p">
      <template #project>
        <span class="text-toned">{{ projectTitle }}</span>
      </template>
    </i18n-t>
    <div class="my-4 flex flex-row justify-between gap-4 items-center">
      <div class="flex flex-row items-center justify-start gap-4">
        <UButton
          @click="editProjectTitleOpen = true"
          icon="material-symbols:edit-sharp"
          color="primary"
          variant="solid"
          >{{ t("overview.editProject") }}</UButton
        >
        <UButton
          @click="router.push('/export')"
          color="secondary"
          variant="soft"
          icon="material-symbols:code-sharp"
          >{{ t("overview.compileProject") }}</UButton
        >
        <UButton
          icon="material-symbols:settings-sharp"
          @click="router.push('/settings')"
          color="secondary"
          variant="soft"
          >{{ t("overview.projectSettings") }}</UButton
        >
      </div>
      <UButton
        v-if="isNativeApp"
        @click="showDeleteConfirm = true"
        color="error"
        variant="soft"
        icon="material-symbols:delete-outline-sharp"
        >{{ t("overview.deleteProject") }}</UButton
      >
    </div>
    <div v-if="isNativeApp">
      <p>{{ t("overview.manageLocalProjects") }}</p>
      <UButton
        @click="projectListOpen = true"
        icon="material-symbols:lists-sharp"
        class="mt-4"
        variant="solid"
        color="primary"
        >{{ t("overview.projectList") }}</UButton
      >
    </div>
    <div class="h-12" />
  </div>
  <ProjectList v-model:open="projectListOpen" />
  <CreateFileDialog v-model:open="editProjectTitleOpen" mode="Update" />
  <ConfirmDialog
    v-model:open="showDeleteConfirm"
    :title="t('overview.deleteConfirm.title')"
    :description="
      t('overview.deleteConfirm.description', {
        project: projectTitle,
        author: projectAuthor,
        path: currentProjectPath,
      })
    "
    :confirm-label="t('common.delete')"
    color="error"
    icon="material-symbols:delete-outline-sharp"
    @confirm="deleteOpenProject" />
  <ConfirmDialog
    v-model:open="showExitConfirm"
    :title="t('overview.exitConfirm.title')"
    :description="t('overview.exitConfirm.description', { project: projectTitle })"
    :confirm-label="t('overview.exitConfirm.confirm')"
    color="primary"
    icon="material-symbols:close"
    @confirm="unloadProject" />
</template>

<script setup lang="ts">
import { storeToRefs } from "pinia";
import { useContentStore } from "../../stores/content";
import StatsCard from "./StatsCard.vue";
import ProjectList from "../forms/ProjectList.vue";
import { computed, ref } from "vue";
import { useRouter } from "vue-router";
import CreateFileDialog from "../forms/CreateFileDialog.vue";
import { useAppStore } from "../../stores/app.ts";
import { useProjectHandler } from "../../composables/projectHandler.ts";
import { useI18n } from "vue-i18n";

const router = useRouter();
const { t } = useI18n();

const { unloadProject, deleteProject, openProjectInExplorer } =
  useProjectHandler();

const {
  projectTitle,
  projectAuthor,
  meta,
  dialogues,
  stories,
  storyVariables,
  storyNodes,
  languages,
  events,
  computedProperties,
  textColors,
  customFields,
} = storeToRefs(useContentStore());

const { isNativeApp, currentProjectPath } = storeToRefs(useAppStore());

const projectListOpen = ref<boolean>(false);
const showDeleteConfirm = ref<boolean>(false);
const showExitConfirm = ref<boolean>(false);
const editProjectTitleOpen = ref<boolean>(false);

async function deleteOpenProject(): Promise<void> {
  const res = await deleteProject(currentProjectPath.value);
  if (res) router.push("/");
}
const greetingMessage = computed<string>(() => {
  const name = projectAuthor.value;
  const hour = new Date().getHours();

  let period: string;
  if (hour >= 4 && hour <= 6) period = "earlyMorning";
  else if (hour >= 7 && hour <= 12) period = "morning";
  else if (hour >= 13 && hour <= 16) period = "afternoon";
  else if (hour >= 17 && hour <= 21) period = "evening";
  else period = "night";

  // two variants per period in en.json
  const variant = Math.floor(Math.random() * 2);
  return t(`overview.greetings.${period}.${variant}`, { name });
});
</script>
