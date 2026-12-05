<script setup lang="ts">
import { ref, watch } from "vue";
import { useProjectHandler } from "../../composables/projectHandler";
import { useWidget } from "../../composables/widget";
import { useRouter } from "vue-router";
import { storeToRefs } from "pinia";
import { useAppStore } from "../../stores/app";
import { open as openFileDialog } from "@tauri-apps/plugin-dialog";
import { readTextFile } from "@tauri-apps/plugin-fs";

const router = useRouter();

const open = defineModel<boolean>("open", { default: false });
const uploadedFile = ref<File | null>(null);
const json = ref<any>(undefined);
const selectedPath = ref<string>("");

const { isNativeApp } = storeToRefs(useAppStore());
const { importProject } = useProjectHandler();
const { displayError, displaySuccess } = useWidget();

async function onConfirm() {
  if (!json.value) {
    displayError("Empty project file. Please try again with a valid file");
    return;
  }

  const res = await importProject(
    json.value,
    isNativeApp.value ? selectedPath.value : undefined,
  );
  if (!res) return;

  displaySuccess(`Successfully imported project ${json.value.projectTitle}`);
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
    displayError("An error occurred importing your project");
  }
}

async function pickNativeFile(): Promise<void> {
  const path = await openFileDialog({
    multiple: false,
    directory: false,
    filters: [{ name: "Project file", extensions: ["json"] }],
  });
  if (!path) return;

  try {
    json.value = JSON.parse(await readTextFile(path));
    selectedPath.value = path;
  } catch (err) {
    console.error(`Error importing project: ${err}`);
    json.value = undefined;
    selectedPath.value = "";
    displayError("An error occurred reading your project file");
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
  <UModal v-model:open="open" title="Import project">
    <template #body>
      <div v-if="isNativeApp" class="flex flex-col gap-3">
        <div class="flex flex-row gap-2 items-center w-full">
          <UInput
            class="w-full"
            readonly
            :model-value="selectedPath"
            placeholder="No file selected" />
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
        label="Drop your project file here"
        description="Your project file is a JSON file containing an entire project."
        v-model="uploadedFile"
        @update:model-value="handleFileUpload" />
    </template>

    <template #footer>
      <div class="flex flex-row gap-4 justify-end w-full">
        <UButton variant="ghost" color="neutral" @click="onCancel">
          Cancel
        </UButton>
        <UButton @click="onConfirm">Import</UButton>
      </div>
    </template>
  </UModal>
</template>
