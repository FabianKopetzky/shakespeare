<script setup lang="ts">
import { computed, nextTick, ref } from "vue";
import { useContentStore } from "../../stores/content.ts";
import type { CustomFieldSchema } from "../../types/schema.ts";
import CustomFieldItem from "./CustomFieldItem.vue";
import CustomFieldInput from "./CustomFieldInput.vue";
import { useAppStore } from "../../stores/app.ts";
import { useProjectHandler } from "../../composables/projectHandler.ts";
import { storeToRefs } from "pinia";
import { useI18n } from "vue-i18n";

const { t } = useI18n();

const { customFields, dialogues, stories, storyNodes, settings } =
  storeToRefs(useContentStore());
const addCustomFieldModalOpen = ref<boolean>(false);

const { isNativeApp, currentProjectPath } = storeToRefs(useAppStore());
const { saveCurrentProject } = useProjectHandler();

async function addNewField(field: CustomFieldSchema) {
  customFields.value.push(field);

  ensureCustomFields(field);

  await nextTick();
  if (settings.value.autoSaveProject && isNativeApp) {
    await saveCurrentProject(
      currentProjectPath.value,
      settings.value.showAutoSaveMessages,
    );
  }
}
async function editField(field: CustomFieldSchema) {
  const idx = customFields.value.findIndex((f) => f.name == field.name);
  if (idx >= 0 && idx < customFields.value.length) {
    customFields.value[idx] = field;

    ensureCustomFields(field);
  }

  await nextTick();
  if (settings.value.autoSaveProject && isNativeApp) {
    await saveCurrentProject(
      currentProjectPath.value,
      settings.value.showAutoSaveMessages,
    );
  }
}

function ensureCustomFields(field: CustomFieldSchema) {
  // add the field to all existing instances
  switch (field.model) {
    case "dialogue":
      for (const dialogue of dialogues.value) {
        if (!dialogue) continue;
        if (!dialogue?.fields) dialogue.fields = { data: [] };
        const includes = dialogue?.fields?.data.find(
          (f) => f.name === field.name,
        );
        if (!includes) {
          dialogue?.fields?.data.push({
            name: field.name,
            value: field.defaultValue,
          });
        }
      }
      break;
    case "dialogue_sentence":
      for (const dialogue of dialogues.value) {
        if (!dialogue) continue;
        for (const sentence of dialogue.sentences) {
          if (!sentence) continue;
          if (!sentence.fields) sentence.fields = { data: [] };
          const includes = sentence?.fields?.data?.find(
            (f) => f.name === field.name,
          );
          if (!includes) {
            sentence?.fields?.data.push({
              name: field.name,
              value: field.defaultValue,
            });
          }
        }
      }
      break;
    case "branch":
      for (const node of Object.values(storyNodes)) {
        if (!node || node.type !== "branch") continue;

        for (const branch of node.branches) {
          if (!branch) continue;
          if (!branch.fields) branch.fields = { data: [] };
          const includes = branch?.fields?.data?.find(
            (f: any) => f.name === field.name,
          );
          if (!includes) {
            branch?.fields?.data.push({
              name: field.name,
              value: field.defaultValue,
            });
          }
        }
      }
      break;
    case "story":
      for (const story of stories.value) {
        if (!story) continue;
        if (!story.fields) story.fields = { data: [] };
        const includes = story?.fields?.data.find((f) => f.name === field.name);
        if (!includes) {
          story?.fields?.data.push({
            name: field.name,
            value: field.defaultValue,
          });
        }
      }
      break;
  }
}
async function deleteField(name: string) {
  const idx = customFields.value.findIndex((f) => f.name == name);
  if (idx < 0) return;

  // clean up fields
  const field = customFields.value[idx];
  switch (field.model) {
    case "dialogue":
      for (const dialogue of dialogues.value) {
        if (!dialogue?.fields?.data) continue;
        dialogue.fields.data = dialogue?.fields?.data.filter(
          (f) => f.name !== name,
        );
      }
      break;
    case "dialogue_sentence":
      for (const dialogue of dialogues.value) {
        if (!dialogue) continue;
        for (const sentence of dialogue.sentences) {
          if (!sentence?.fields?.data) continue;
          sentence.fields.data = sentence.fields.data.filter(
            (f) => f.name !== name,
          );
        }
      }
      break;
    case "branch":
      for (const node of Object.values(storyNodes)) {
        if (!node || node.type !== "branch") continue;
        for (const branch of node.branches) {
          if (!branch?.fields?.data) continue;
          branch.fields.data = branch.fields.data.filter(
            (f: any) => f.name !== name,
          );
        }
      }
      break;
    case "story":
      for (const story of stories.value) {
        if (!story?.fields?.data) continue;
        story.fields.data = story?.fields?.data.filter((f) => f.name !== name);
      }
      break;
  }

  customFields.value.splice(idx, 1);

  await nextTick();
  if (settings.value.autoSaveProject && isNativeApp) {
    await saveCurrentProject(
      currentProjectPath.value,
      settings.value.showAutoSaveMessages,
    );
  }
}

const dialogueExtensions = computed(() =>
  customFields.value.filter((f) => f.model === "dialogue"),
);
const sentenceExtensions = computed(() =>
  customFields.value.filter((f) => f.model === "dialogue_sentence"),
);
const storyExtensions = computed(() =>
  customFields.value.filter((f) => f.model === "story"),
);
const branchExtensions = computed(() =>
  customFields.value.filter((f) => f.model === "branch"),
);
const extensionLists = computed(() => [
  { label: t("extensions.groups.dialogue"), fields: dialogueExtensions.value },
  {
    label: t("extensions.groups.dialogueSentence"),
    fields: sentenceExtensions.value,
  },
  { label: t("extensions.groups.story"), fields: storyExtensions.value },
  { label: t("extensions.groups.branch"), fields: branchExtensions.value },
]);
</script>

<template>
  <div>
    <div class="flex flex-col sm:flex-row gap-2 justify-between mb-12">
      <div
        class="flex flex-row gap-2 items-center justify-between sm:justify-start">
        <h2>{{ t("extensions.title") }}</h2>
        <Help
          :title="t('extensions.title')"
          :messageHtml="t('extensions.help')" />
      </div>
      <UButton
        icon="material-symbols:add-box-sharp"
        @click="addCustomFieldModalOpen = true"
        >{{ t("extensions.new") }}</UButton
      >
    </div>

    <template v-if="customFields.length > 0">
      <template v-for="group in extensionLists" :key="group.label">
        <div v-if="group.fields.length > 0">
          <p class="text-dimmed text-sm mb-2">{{ group.label }}</p>
          <div class="flex flex-col gap-2 mb-8">
            <CustomFieldItem
              v-for="field in group.fields"
              @edit="editField"
              @delete="deleteField"
              :field="field" />
          </div>
        </div>
      </template>
    </template>
    <template v-else>
      <div class="flex flex-col items-center justify-center text-muted">
        <UIcon name="mingcute:empty-box-fill" class="w-12 h-12" />
        <span>{{ t("extensions.empty") }}</span>
      </div>
    </template>

    <CustomFieldInput
      v-model:open="addCustomFieldModalOpen"
      @submit="addNewField"
      :field="undefined"
      mode="Create" />
  </div>
</template>
