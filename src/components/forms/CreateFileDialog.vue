<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useProjectHandler } from "../../composables/projectHandler";
import { useWidget } from "../../composables/widget";
import { useRouter } from "vue-router";
import type { FormMode } from "../../types/schema";
import { storeToRefs } from "pinia";
import { useAppStore } from "../../stores/app";
import { useContentStore } from "../../stores/content";
import { open as openFileDialog } from "@tauri-apps/plugin-dialog";
import { useI18n } from "vue-i18n";

interface Props {
  mode?: FormMode;
}

const props = withDefaults(defineProps<Props>(), {
  mode: "Create",
});

const open = defineModel<boolean>("open", { default: false });
const { t } = useI18n();
const router = useRouter();

const { projectLoaded, isNativeApp } = storeToRefs(useAppStore());
const { projectTitle, projectAuthor } = storeToRefs(useContentStore());

const { createProject, renameCurrentProject } = useProjectHandler();
const { displayError, displaySuccess } = useWidget();

const title = ref<string>("");
const author = ref<string>("");

const directory = ref<string>("");

const showDirectoryInput = computed<boolean>(
  () => isNativeApp.value && props.mode === "Create",
);
const isInStreamingAssets = computed<boolean>(() =>
  /(^|[\\/])streamingassets([\\/]|$)/i.test(directory.value),
);

async function pickDirectory(): Promise<void> {
  const path = await openFileDialog({
    directory: true,
    multiple: false,
    defaultPath: directory.value || undefined,
  });
  if (path) directory.value = path;
}

const showUpdateConfirm = ref<boolean>(false);
const MAX_TITLE_LENGTH = 30;
const RESERVED_FILENAMES = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i;

watch(open, (isOpen) => {
  if (isOpen) {
    showUpdateConfirm.value = false;
    if (props.mode !== "Create" && projectLoaded.value) {
      author.value = projectAuthor.value;
      title.value = projectTitle.value;
    } else {
      author.value = "";
      title.value = "";
    }
    directory.value = "";
  }
});

//* VALIDATION

function validate(): boolean {
  if (!title.value) {
    displayError(t("createProject.errors.titleEmpty"));
    return false;
  }
  if (title.value.length > MAX_TITLE_LENGTH) {
    displayError(t("createProject.errors.titleTooLong", { max: MAX_TITLE_LENGTH }));
    return false;
  }
  if (!/^[A-Za-z0-9_]+$/.test(title.value)) {
    displayError(t("createProject.errors.titleInvalid"));
    return false;
  }
  if (RESERVED_FILENAMES.test(title.value)) {
    displayError(t("createProject.errors.titleReserved", { title: title.value }));
    return false;
  }
  if (!author.value.trim()) {
    displayError(t("createProject.errors.authorEmpty"));
    return false;
  }
  if (author.value.length >= 35) {
    displayError(t("createProject.errors.authorTooLong", { max: 34 }));
    return false;
  }
  if (showDirectoryInput.value && !directory.value) {
    displayError(t("messages.chooseDirectory"));
    return false;
  }
  return true;
}

//* ACTIONS
function onSubmit(): void {
  if (props.mode === "Create") {
    onConfirm();
  } else {
    onUpdate();
  }
}

async function onConfirm(): Promise<void> {
  if (!validate()) return;

  const res = await createProject(
    title.value,
    author.value.trim(),
    showDirectoryInput.value ? directory.value : undefined,
  );
  if (!res) return;

  displaySuccess(t("createProject.created", { project: title.value }));
  router.push("/");

  title.value = "";
  author.value = "";
  directory.value = "";

  open.value = false;
}

function onUpdate(): void {
  if (!validate()) return;

  if (
    title.value === projectTitle.value &&
    author.value.trim() === projectAuthor.value
  ) {
    open.value = false;
    return;
  }

  showUpdateConfirm.value = true;
}

async function confirmUpdateProject(): Promise<void> {
  const res = await renameCurrentProject(title.value, author.value.trim());
  if (!res) return;

  open.value = false;
}

function onCancel() {
  open.value = false;
}
</script>

<template>
  <UModal
    v-model:open="open"
    :title="
      props.mode === 'Create'
        ? t('createProject.createTitle')
        : t('createProject.updateTitle')
    ">
    <template #body>
      <div class="flex flex-col gap-3">
        <UFormField class="w-full" :label="t('createProject.projectTitle')">
          <UInput class="w-full" v-model="title" />
        </UFormField>
        <UFormField class="w-full" :label="t('createProject.projectAuthor')">
          <UInput class="w-full" v-model="author" />
        </UFormField>
        <UFormField
          v-if="showDirectoryInput"
          class="w-full"
          :label="t('createProject.directory')"
          :hint="title ? `${title}.json` : undefined">
          <div class="flex flex-row gap-2 items-center w-full">
            <UInput
              class="w-full"
              readonly
              :model-value="directory"
              :placeholder="t('createProject.noDirectory')" />
            <UButton
              icon="material-symbols:folder-open-sharp"
              color="secondary"
              variant="soft"
              @click="pickDirectory" />
          </div>
          <p
            v-if="isInStreamingAssets"
            class="mt-2 text-sm flex flex-row gap-1 items-start"
            :class="isInStreamingAssets ? 'text-warning' : 'text-dimmed'">
            <UIcon
              name="material-symbols:warning-outline-sharp"
              class="size-4 mt-0.5 shrink-0" />
            <span v-html="t('createProject.streamingAssetsWarning')" />
          </p>
        </UFormField>
      </div>
    </template>

    <template #footer>
      <div class="flex flex-row gap-4 justify-end w-full">
        <UButton variant="ghost" color="neutral" @click="onCancel">
          {{ t("common.cancel") }}
        </UButton>
        <UButton @click="onSubmit">{{
          props.mode === "Create"
            ? t("createProject.createButton")
            : t("createProject.updateButton")
        }}</UButton>
      </div>
    </template>
  </UModal>
  <ConfirmDialog
    v-model:open="showUpdateConfirm"
    :title="t('createProject.updateConfirm.title')"
    :description="
      t(
        isNativeApp
          ? 'createProject.updateConfirm.descriptionNative'
          : 'createProject.updateConfirm.description',
        {
          oldTitle: projectTitle,
          oldAuthor: projectAuthor,
          title,
          author,
        },
      )
    "
    :confirm-label="t('createProject.updateConfirm.confirm')"
    color="primary"
    icon="material-symbols:edit-sharp"
    @confirm="confirmUpdateProject" />
</template>
