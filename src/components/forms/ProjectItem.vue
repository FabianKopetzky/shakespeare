<script setup lang="ts">
import { ref } from "vue";
import ConfirmDialog from "./ConfirmDialog.vue";
import type { ProjectFileEntry } from "../../composables/projectHandler.ts";
import { storeToRefs } from "pinia";
import { useAppStore } from "../../stores/app.ts";

interface Props {
  project: ProjectFileEntry;
  isCurrent: boolean;
}
const props = defineProps<Props>();
const emit = defineEmits<{
  (e: "delete", path: string): void;
  (e: "remove", path: string): void;
  (e: "open", path: string): void;
}>();

const showDeleteConfirm = ref<boolean>(false);
const showRemoveConfirm = ref<boolean>(false);
const showOpenConfirm = ref<boolean>(false);

const { projectLoaded } = storeToRefs(useAppStore());

function confirmDelete(): void {
  emit("delete", props.project.path);
}
function confirmRemove(): void {
  emit("remove", props.project.path);
}
function confirmOpen(): void {
  emit("open", props.project.path);
}
</script>

<template>
  <div
    class="flex flex-row gap-4 h-10 justify-start items-center bg-elevated w-full">
    <div class="flex flex-row gap-4 h-full w-full items-center justify-between">
      <div class="flex flex-row gap-2 items-center justify-start ml-2 min-w-0">
        <UIcon
          class="h-6 w-auto aspect-square shrink-0"
          :class="{ 'text-error': !props.project.exists }"
          :name="
            props.project.exists
              ? 'mdi:feather'
              : 'material-symbols:link-off-sharp'
          " />
        <p
          class="font-semibold max-w-50 truncate"
          :class="{ 'text-dimmed line-through': !props.project.exists }">
          {{ props.project.name }}
        </p>
        <UTooltip :text="props.project.path" :delayDuration="300">
          <p
            v-if="props.project.exists"
            class="ml-2 text-dimmed max-w-70 truncate">
            {{ props.project.path }}
          </p>
          <p v-else class="ml-2 text-error text-sm max-w-70 truncate">
            Path does not exist anymore
          </p>
        </UTooltip>
      </div>
      <div class="flex flex-row shrink-0">
        <template v-if="!props.isCurrent">
          <UTooltip
            v-if="props.project.exists"
            text="Open project"
            :delayDuration="50">
            <UButton
              @click="
                () => {
                  if (projectLoaded) showOpenConfirm = true;
                  else confirmOpen();
                }
              "
              variant="ghost"
              color="secondary"
              class="aspect-square h-10 w-auto"
              :ui="{ base: 'flex items-center justify-center' }"
              icon="material-symbols:file-open-sharp"
          /></UTooltip>
          <UTooltip text="Remove from list" :delayDuration="50">
            <UButton
              @click="
                () => {
                  // a missing file has nothing left to keep, so skip the confirm
                  if (props.project.exists) showRemoveConfirm = true;
                  else confirmRemove();
                }
              "
              variant="ghost"
              icon="material-symbols:playlist-remove"
              class="aspect-square h-10 w-auto"
              :ui="{ base: 'flex items-center justify-center' }"
              :color="props.project.exists ? 'secondary' : 'error'" />
          </UTooltip>
          <UTooltip
            v-if="props.project.exists"
            text="Delete project file"
            :delayDuration="50">
            <UButton
              @click="showDeleteConfirm = true"
              variant="ghost"
              icon="material-symbols:delete-outline-sharp"
              class="aspect-square h-10 w-auto"
              :ui="{ base: 'flex items-center justify-center' }"
              color="secondary" />
          </UTooltip>
        </template>
        <div v-else class="px-4 flex flex-row items-center gap-2">
          <UIcon
            class="size-4 text-primary"
            name="material-symbols:kid-star-sharp" />
          <span class="select-none font-semibold text-primary text-sm"
            >Current</span
          >
        </div>
      </div>
    </div>
  </div>

  <ConfirmDialog
    v-model:open="showDeleteConfirm"
    title="Delete project file"
    :description="`Are you sure you want to delete the project ${props.project.name}? The file ${props.project.path} will be removed from your disk, but already compiled or downloaded files remain untouched. This cannot be undone.`"
    confirm-label="Delete"
    color="error"
    icon="material-symbols:delete-outline-sharp"
    @confirm="confirmDelete" />
  <ConfirmDialog
    v-model:open="showRemoveConfirm"
    title="Remove from list"
    :description="`Remove ${props.project.name} from your project list? The file ${props.project.path} stays on your disk, and you can import it again at any time.`"
    confirm-label="Remove"
    color="primary"
    icon="material-symbols:playlist-remove"
    @confirm="confirmRemove" />
  <ConfirmDialog
    v-model:open="showOpenConfirm"
    title="Open project"
    :description="`Are you sure you want to open ${props.project.name}? Changes in your current project will not be saved. Verify that your current project is saved before opening a new project.`"
    confirm-label="Open"
    color="primary"
    icon="material-symbols:file-open-sharp"
    @confirm="confirmOpen" />
</template>
