<script setup lang="ts">
import { nextTick, ref } from "vue";
import { useContentStore } from "../../stores/content.ts";
import type { Event } from "../../types/schema.ts";
import EventItem from "./EventItem.vue";
import EventInput from "./EventInput.vue";
import { storeToRefs } from "pinia";
import { useAppStore } from "../../stores/app.ts";
import { useProjectHandler } from "../../composables/projectHandler.ts";

const { events, storyNodes, settings } = storeToRefs(useContentStore());
const addEventModalOpen = ref<boolean>(false);

const { isNativeApp, currentProjectPath } = storeToRefs(useAppStore());
const { saveCurrentProject } = useProjectHandler();

async function addEvent(event: Event) {
  events.value.push(event);

  await nextTick();
  if (settings.value.autoSaveProject && isNativeApp) {
    await saveCurrentProject(
      currentProjectPath.value,
      settings.value.showAutoSaveMessages,
    );
  }
}
async function editEvent(event: Event) {
  const idx = events.value.findIndex((e) => e.name == event.name);
  if (idx >= 0 && idx < events.value.length) {
    events.value[idx] = event;
  }

  await nextTick();
  if (settings.value.autoSaveProject && isNativeApp) {
    await saveCurrentProject(
      currentProjectPath.value,
      settings.value.showAutoSaveMessages,
    );
  }
}
async function deleteEvent(name: string) {
  const idx = events.value.findIndex((e) => e.name == name);
  if (idx < 0) return;

  for (const node of Object.keys(storyNodes.value)) {
    if (
      storyNodes.value[node].type === "event" &&
      storyNodes.value[node].event === name
    ) {
      storyNodes.value[node].event = null;
      storyNodes.value[node].args = [];
    }
  }
  events.value.splice(idx, 1);

  await nextTick();
  if (settings.value.autoSaveProject && isNativeApp) {
    await saveCurrentProject(
      currentProjectPath.value,
      settings.value.showAutoSaveMessages,
    );
  }
}
</script>

<template>
  <div>
    <div class="flex flex-col sm:flex-row gap-2 justify-between mb-12">
      <div
        class="flex flex-row gap-2 items-center justify-between sm:justify-start">
        <h2>{{ $t("events.title") }}</h2>
        <Help
          :title="$t('events.title')"
          :messageHtml="$t('events.help')" />
      </div>
      <UButton
        icon="material-symbols:add-box-sharp"
        @click="addEventModalOpen = true"
        >{{ $t("events.new") }}</UButton
      >
    </div>

    <template v-if="events.length > 0">
      <div v-for="event in events" :key="event.name" class="mb-2">
        <EventItem @edit="editEvent" @delete="deleteEvent" :event="event" />
      </div>
    </template>
    <template v-else>
      <div class="flex flex-col items-center justify-center text-muted">
        <UIcon name="mingcute:empty-box-fill" class="w-12 h-12" />
        <span>{{ $t("events.empty") }}</span>
      </div>
    </template>

    <EventInput
      v-model:open="addEventModalOpen"
      @submit="addEvent"
      :event="undefined"
      mode="Create" />
  </div>
</template>
