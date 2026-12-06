<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useWidget } from "../../composables/widget";
import { useTranslationMapping } from "../../composables/translationMapping";
import { useContentStore } from "../../stores/content";
import { storeToRefs } from "pinia";
import { useI18n } from "vue-i18n";

const { t } = useI18n();

const { projectTitle } = storeToRefs(useContentStore());

const open = defineModel<boolean>("open", { default: false });
const uploadedFile = ref<File | null>(null);
const csvRows = ref<string[]>([]);

const { importTranslationMap } = useTranslationMapping();
const { displayError, displaySuccess } = useWidget();

const placeholder = ref<string>("");
const separator = ref<string>(";");
watch(open, (isOpen) => {
  if (isOpen) {
    placeholder.value = "<N/A>";
    separator.value = ";";
    csvRows.value = [];
  }
});

const separatorOptions = computed(() => [
  { label: t("translationMap.semicolon"), value: ";" },
  { label: t("translationMap.comma"), value: "," },
]);

function onConfirm() {
  if (!separator.value) return;
  if (!csvRows || csvRows.value.length <= 0) {
    displayError(t("translationMap.errors.empty"));
    return;
  }

  importTranslationMap(csvRows.value, placeholder.value, separator.value);

  displaySuccess(
    t("translationMap.imported", { project: projectTitle.value }),
  );

  open.value = false;
}
function onCancel() {
  open.value = false;
}

async function handleFileUpload(file: File | null): Promise<void> {
  if (!file) return;
  try {
    const txt = await file.text();
    const rows = txt.trim().split(/\r?\n/);
    csvRows.value = rows;
  } catch (err) {
    console.error(`Error importing project: ${err}`);
    displayError(t("translationMap.errors.readFailed"));
  }
}
</script>

<template>
  <UModal v-model:open="open" :title="t('translationMap.importTitle')">
    <template #body>
      <div class="flex flex-row gap-2 w-full mb-4">
        <UFormField
          class="flex-2"
          :label="t('translationMap.placeholder')"
          :help="t('translationMap.importPlaceholderHelp')">
          <UInput class="w-full" v-model="placeholder" />
        </UFormField>
        <UFormField class="flex-1" :label="t('translationMap.separator')">
          <USelect
            :items="separatorOptions"
            class="w-full"
            v-model="separator" />
        </UFormField>
      </div>
      <UFileUpload
        icon="mdi:import"
        type="file"
        accept=".csv,text/json"
        :label="t('translationMap.dropLabel')"
        :description="t('translationMap.dropDescription')"
        v-model="uploadedFile"
        @update:model-value="handleFileUpload" />
    </template>

    <template #footer>
      <div class="flex flex-row gap-4 justify-end w-full">
        <UButton variant="ghost" color="neutral" @click="onCancel">
          {{ $t("common.cancel") }}
        </UButton>
        <UButton @click="onConfirm">{{ t("importProject.confirm") }}</UButton>
      </div>
    </template>
  </UModal>
</template>
