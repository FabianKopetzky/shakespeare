<script setup lang="ts">
import TabButton from "./widget/TabButton.vue";
</script>

<template>
  <aside class="flex flex-col justify-start items-center px-0 pt-40 bg-muted">
    <TabButton :tooltip="$t('nav.home')" icon="material-symbols:home-sharp" link="/" />
    <TabButton
      :tooltip="$t('nav.schema')"
      icon="material-symbols:database-sharp"
      link="/schema" />
    <TabButton
      :tooltip="$t('nav.dialogue')"
      icon="material-symbols:forum-sharp"
      link="/dialogues" />
    <TabButton
      :tooltip="$t('nav.stories')"
      icon="material-symbols:import-contacts-sharp"
      link="/stories" />
    <TabButton
      :tooltip="$t('nav.settings')"
      icon="material-symbols:settings-sharp"
      link="/settings" />
    <TabButton
      :tooltip="$t('nav.export')"
      icon="material-symbols:code-sharp"
      link="/export" />
  </aside>
</template>
