<template>
  <UModal
    v-model:open="open"
    title="Project List"
    :ui="{ content: 'max-w-2xl' }">
    <template #body>
      <div v-if="isNativeApp">
        <div v-if="projects.length > 0">
          <UFormField class="w-full">
            <UInput
              class="w-full"
              size="lg"
              placeholder="Search projects..."
              leading-icon="material-symbols:search-sharp"
              v-model="currentSearch" />
          </UFormField>
          <div
            v-if="filteredProjects.length > 0"
            class="mt-4 h-100 overflow-y-scroll flex flex-col justify-start gap-2 w-full">
            <ProjectItem
              v-for="project in filteredProjects"
              :key="project.path"
              :project="project"
              :is-current="project.path === currentProjectPath"
              @delete="deleteProjectFromList"
              @remove="removeProjectReference"
              @open="openProjectFromList" />
          </div>
          <div
            v-else
            class="h-100 flex flex-col flex-1 self-center items-center justify-center text-muted">
            <UIcon
              name="material-symbols:sentiment-dissatisfied"
              class="w-12 h-12" />
            <span>No projects match your search</span>
          </div>
        </div>
        <div v-else>
          <div
            class="h-100 flex flex-col flex-1 self-center items-center justify-center gap-4 text-center">
            <UIcon name="mdi:import" class="w-12 h-12 text-muted" />
            <p class="text-muted max-w-100">
              Already have a project file? Import it to add it to your list.
            </p>
            <UButton icon="mdi:import" @click="openImportDialog"
              >Import project</UButton
            >
          </div>
        </div>
      </div>
      <div v-else>
        <p class="text-error">
          A project list is only available in the native app.
        </p>
      </div>
    </template>
  </UModal>
  <ImportFileDialog v-model:open="importDialogOpen" />
</template>
<script setup lang="ts">
import { storeToRefs } from "pinia";
import { useAppStore } from "../../stores/app";
import { computed, ref, watch } from "vue";
import { useProjectHandler } from "../../composables/projectHandler";
import type { ProjectFileEntry } from "../../composables/projectHandler";
import ProjectItem from "./ProjectItem.vue";
import ImportFileDialog from "./ImportFileDialog.vue";
import { useRouter } from "vue-router";

const { isNativeApp, currentProjectPath } = storeToRefs(useAppStore());
const { deleteProject, removeProjectFromList, openProject, getProjects } =
  useProjectHandler();

const open = defineModel<boolean>("open", { default: false });

const projects = ref<ProjectFileEntry[]>([]);
const currentSearch = ref<string>("");
const importDialogOpen = ref<boolean>(false);

function openImportDialog(): void {
  open.value = false;
  importDialogOpen.value = true;
}

const router = useRouter();

const filteredProjects = computed<ProjectFileEntry[]>(() => {
  return projects.value.filter(
    (p) =>
      p?.name.toLowerCase().includes(currentSearch.value.toLowerCase()) ||
      p?.path.toLowerCase().includes(currentSearch.value.toLowerCase()),
  );
});

async function deleteProjectFromList(projectPath: string): Promise<void> {
  const res = await deleteProject(projectPath);
  if (res) await regenerateProjects();
}
async function removeProjectReference(projectPath: string): Promise<void> {
  const res = await removeProjectFromList(projectPath);
  if (res) await regenerateProjects();
}
async function openProjectFromList(projectPath: string): Promise<void> {
  const res = await openProject(projectPath);
  if (res) {
    router.push("/");
    open.value = false;
  } else {
    await regenerateProjects();
  }
}

watch(open, async (isOpen) => {
  if (isOpen) {
    currentSearch.value = "";
    await regenerateProjects();
  }
});

async function regenerateProjects(): Promise<void> {
  projects.value = await getProjects();
}
</script>
