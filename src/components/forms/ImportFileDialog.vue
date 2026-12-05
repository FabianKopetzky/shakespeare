<script setup lang="ts">
import { ref, watch } from "vue";
import { useProjectHandler } from "../../composables/projectHandler";
import { useWidget } from "../../composables/widget";
import { useRouter } from "vue-router";
import { storeToRefs } from "pinia";
import { useAppStore } from "../../stores/app";
import { open as openFileDialog } from "@tauri-apps/plugin-dialog";
import { readTextFile } from "@tauri-apps/plugin-fs";
import { useI18n } from "vue-i18n";

const router = useRouter();
const { t } = useI18n();

const open = defineModel<boolean>("open", { default: false });
const uploadedFile = ref<File | null>(null);
const json = ref<any>(undefined);
const selectedPath = ref<string>("");

const { isNativeApp } = storeToRefs(useAppStore());
const { importProject } = useProjectHandler();
const { displayError, displaySuccess } = useWidget();

async function onConfirm() {
  if (!json.value) {
    displayError(t("importProject.errors.empty"));
    return;
  }

  const res = await importProject(
    json.value,
    isNativeApp.value ? selectedPath.value : undefined,
  );
  if (!res) return;

  displaySuccess(
    t("importProject.imported", { project: json.value.projectTitle }),
  );
  router.push("/");

  open.value = false;
}
function onCancel() {
  open.value = false;
}

async function handleFileUpload(file: File | null): Promise<void> {
  if (!file) return;
  try {
    const txt = await file.text();
    json.value = JSON.parse(txt);
  } catch (err) {
    console.error(`Error importing project: ${err}`);
    displayError(t("importProject.errors.importFailed"));
  }
}

async function pickNativeFile(): Promise<void> {
  const path = await openFileDialog({
    multiple: false,
    directory: false,
    filters: [{ name: t("importProject.fileFilter"), extensions: ["json"] }],
  });
  if (!path) return;

  try {
    json.value = JSON.parse(await readTextFile(path));
    selectedPath.value = path;
  } catch (err) {
    console.error(`Error importing project: ${err}`);
    json.value = undefined;
    selectedPath.value = "";
    displayError(t("importProject.errors.readFailed"));
  }
}

watch(open, (isOpen) => {
  if (isOpen) {
    json.value = undefined;
    selectedPath.value = "";
  }
});
</script>

<template>
  <UModal v-model:open="open" :title="t('importProject.title')">
    <template #body>
      <div v-if="isNativeApp" class="flex flex-col gap-3">
        <div class="flex flex-row gap-2 items-center w-full">
          <UInput
            class="w-full"
            readonly
            :model-value="selectedPath"
            :placeholder="t('importProject.noFile')" />
          <UButton
            icon="material-symbols:folder-open-sharp"
            color="secondary"
            variant="soft"
            @click="pickNativeFile" />
        </div>
      </div>
      <UFileUpload
        v-else
        icon="mdi:import"
        type="file"
        accept=".json,application/json"
        :label="t('importProject.dropLabel')"
        :description="t('importProject.dropDescription')"
        v-model="uploadedFile"
        @update:model-value="handleFileUpload" />
    </template>

    <template #footer>
      <div class="flex flex-row gap-4 justify-end w-full">
        <UButton variant="ghost" color="neutral" @click="onCancel">
          {{ t("common.cancel") }}
        </UButton>
        <UButton @click="onConfirm">{{ t("importProject.confirm") }}</UButton>
      </div>
    </template>
  </UModal>
</template>
