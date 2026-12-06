<template>
  <div class="w-full h-full relative">
    <div
      class="flex flex-col justify-center items-center gap-4 min-h-full mx-[5vw]">
      <Hero />
      <div
        class="flex flex-row gap-4 items-center justify-start mt-8 ml-12 w-full">
        <UButton @click="showCreateNewDialogue = true" color="primary" size="xl"
          >{{ $t("title.newProject") }}</UButton
        >
        <UButton
          v-if="!isNativeApp"
          @click="showImportDialogue = true"
          variant="soft"
          color="secondary"
          size="xl"
          >{{ $t("title.importProject") }}</UButton
        >
        <UButton
          v-else
          variant="soft"
          color="secondary"
          size="xl"
          @click="projectListOpen = true"
          >{{ $t("title.openProject") }}</UButton
        >
      </div>
      <div class="flex flex-row gap-4 self-start ml-6 mt-20 w-full">
        <FlipCard
          icon="material-symbols:auto-stories-sharp"
          :title="$t('title.cards.create.title')"
          :content="$t('title.cards.create.content')"
          :backsideContent="$t('title.cards.create.back')" />
        <FlipCard
          icon="material-symbols:code-sharp"
          :title="$t('title.cards.code.title')"
          :content="$t('title.cards.code.content')"
          :backsideContent="$t('title.cards.code.back')" />
        <FlipCard
          icon="material-symbols:build-sharp"
          :title="$t('title.cards.compile.title')"
          :content="$t('title.cards.compile.content')"
          :backsideContent="$t('title.cards.compile.back')" />
      </div>
    </div>
    <div
      class="absolute top-4 right-4 flex flex-row items-center justify-end gap-2">
      <UTooltip :delayDuration="50" :text="$t('title.openDocumentation')">
        <UButton
          @click="
            openLink(
              'https://fabiankopetzky.github.io/unity-docs/#/shakespeare',
            )
          "
          variant="soft"
          color="secondary"
          class="w-12 aspect-square flex items-center justify-center"
          icon="material-symbols:unknown-document-sharp" />
      </UTooltip>
      <UTooltip :delayDuration="50" :text="$t('title.getUnityPackage')">
        <UButton
          @click="openLink('https://assetstore.unity.com/packages/slug/412446')"
          variant="soft"
          color="secondary"
          class="w-12 aspect-square flex items-center justify-center"
          icon="bi:unity" />
      </UTooltip>
      <UTooltip :delayDuration="50" :text="$t('title.downloadDesktopApp')">
        <UButton
          v-if="!isNativeApp"
          @click="openLink('https://github.com/FabianKopetzky/shakespeare')"
          variant="soft"
          color="secondary"
          class="w-12 aspect-square flex items-center justify-center"
          icon="material-symbols:download-sharp" />
      </UTooltip>
    </div>
    <div class="absolute bottom-0 right-0 w-full">
      <p class="text-xs text-muted text-right">
        {{
          $t("title.footer", {
            version: SHAKESPEARE_VERSION,
            year: new Date(Date.now()).getFullYear(),
          })
        }}
      </p>
    </div>
  </div>

  <ImportFileDialog v-model:open="showImportDialogue" />
  <CreateFileDialog v-model:open="showCreateNewDialogue" />
  <ProjectList v-model:open="projectListOpen" />
</template>
<script setup lang="ts">
import { ref } from "vue";
import ImportFileDialog from "../forms/ImportFileDialog.vue";
import CreateFileDialog from "../forms/CreateFileDialog.vue";
import Hero from "./Hero.vue";
import FlipCard from "./FlipCard.vue";
import { storeToRefs } from "pinia";
import { useAppStore } from "../../stores/app.ts";

import { open } from "@tauri-apps/plugin-shell";
import ProjectList from "../forms/ProjectList.vue";
import { SHAKESPEARE_VERSION } from "../../composables/projectHandler.ts";

const { isNativeApp } = storeToRefs(useAppStore());

const showImportDialogue = ref<boolean>(false);
const showCreateNewDialogue = ref<boolean>(false);
const projectListOpen = ref<boolean>(false);

async function openLink(link: string): Promise<void> {
  if (isNativeApp.value) {
    await open(link);
    return;
  }
  window.open(link, "_blank");
}
</script>
