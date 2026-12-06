<template>
  <USlideover
    v-model:open="isOpen"
    :dismissible="false"
    class="w-[40vw] min-w-100 max-w-none">
    <template #header>
      <SlideoverHeader
        :title="t('eventEditor.title')"
        @close="close"
        :save-content="save" />
    </template>
    <template #body>
      <div class="h-full">
        <SlideoverSection :label="t('nodeEditor.properties')" />
        <UFormField
          class="w-full"
          :label="t('eventEditor.event')"
          :help="t('eventEditor.eventHelp')">
          <div class="flex flex-row gap-2 w-full">
            <USelectMenu
              class="w-full flex-1"
              :model-value="eventName"
              @update:model-value="onEventSelect"
              :items="eventOptions"
              value-key="value"
              label-key="label"
              :placeholder="t('eventEditor.selectEvent')" />
            <UButton
              color="neutral"
              variant="outline"
              icon="material-symbols:add-box-sharp"
              @click="createEventModalOpen = true">
              {{ t("common.new") }}
            </UButton>
          </div>
        </UFormField>

        <div v-if="selectedEvent" class="mt-8">
          <SlideoverSection :label="t('eventEditor.event')" />
          <div
            class="bg-muted mt-2 p-4 rounded-none border-accented border flex flex-col justify-start items-start">
            <div
              class="flex flex-row items-center justify-start gap-2"
              :class="{ 'mb-5': selectedEvent.params.length > 0 }">
              <UIcon name="ic:sharp-electric-bolt" class="size-5" />
              <span class="font-semibold"
                >{{ selectedEvent.name }}
                <span class="font-medium text-dimmed"
                  >({{
                    t("eventEditor.paramCount", selectedEvent.params.length)
                  }})</span
                ></span
              >
            </div>

            <div
              v-for="(arg, index) in args"
              :key="arg.name"
              :class="{ 'mt-4': index !== 0 }"
              class="bg-default border border-muted p-3 flex flex-col gap-2 w-full">
              <div class="flex flex-row justify-between items-center w-full">
                <div class="flex flex-row items-center justify-start gap-1">
                  <UIcon
                    :name="typeMeta[paramType(arg.name) as DataType].icon" />
                  <span
                    >{{ arg.name }}
                    <span class="text-dimmed"
                      >({{ paramType(arg.name) }})</span
                    ></span
                  >
                </div>
                <div>
                  <UButton
                    :color="arg.kind === 'literal' ? 'primary' : 'neutral'"
                    :variant="arg.kind === 'literal' ? 'solid' : 'outline'"
                    @click="setArgKind(arg, 'literal')">
                    {{ t("computed.args.literal") }}
                  </UButton>
                  <UButton
                    :color="arg.kind === 'variable' ? 'primary' : 'neutral'"
                    :variant="arg.kind === 'variable' ? 'solid' : 'outline'"
                    @click="setArgKind(arg, 'variable')">
                    {{ t("computed.args.variable") }}
                  </UButton>
                </div>
              </div>

              <template v-if="arg.kind === 'literal'">
                <USelect
                  v-if="paramType(arg.name) === 'Boolean'"
                  class="w-full"
                  v-model="arg.value"
                  :items="[
                    { label: 'true', value: true },
                    { label: 'false', value: false },
                  ]"
                  value-key="value"
                  label-key="label" />
                <UInput
                  v-else
                  class="w-full"
                  v-model="arg.value"
                  :type="paramType(arg.name) === 'Integer' ? 'number' : 'text'"
                  :icon="typeMeta[paramType(arg.name)!].icon" />
              </template>

              <template v-else>
                <USelectMenu
                  v-if="variableOptionsFor(paramType(arg.name)!).length > 0"
                  class="w-full"
                  v-model="arg.value"
                  :items="variableOptionsFor(paramType(arg.name)!)"
                  value-key="value"
                  label-key="label"
                  :placeholder="t('computed.args.selectVariable')" />
                <span v-else class="text-sm text-dimmed">
                  {{
                    t("computed.args.noVariables", {
                      type: typeMeta[paramType(arg.name)!].label,
                    })
                  }}
                </span>
              </template>
            </div>
          </div>
        </div>
      </div>
    </template>
  </USlideover>
  <EventInput
    v-model:open="createEventModalOpen"
    mode="Create"
    :event="undefined"
    @submit="onEventCreated" />
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import type {
  AnyStoryNode,
  EventNode,
  Argument,
  Event,
  DataType,
} from "../../../types/schema.ts";
import { useContentStore } from "../../../stores/content.ts";
import { useWidget } from "../../../composables/widget.ts";
import { useConditionUtils } from "../../../utils/conditionUtils.ts";
import EventInput from "../../forms/EventInput.vue";
import { useI18n } from "vue-i18n";

const { t } = useI18n();

const { displayError } = useWidget();
const { storyNodes, storyVariables, events } = useContentStore();
const { typeMeta } = useConditionUtils();

interface Props {
  eventNodeId: string;
}
const props = defineProps<Props>();
const emit = defineEmits<{
  (e: "onsave", id: string): void;
}>();
const isOpen = defineModel<boolean>("isOpen", { required: true });

const node = ref<EventNode>();
const eventName = ref<string | null>(null);
const args = ref<Argument[]>([]);
const targetId = ref<string | null>(null);

const createEventModalOpen = ref<boolean>(false);

const eventOptions = computed(() =>
  events.map((e) => ({ label: e.name, value: e.name })),
);

const selectedEvent = computed<Event | null>(
  () => events.find((e) => e.name === eventName.value) ?? null,
);

function paramType(argName: string): DataType | undefined {
  return selectedEvent.value?.params.find((p) => p.name === argName)?.type;
}

function variableOptionsFor(type: DataType) {
  return storyVariables
    .filter((v) => v.type === type)
    .map((v) => ({ label: v.name, value: v.name }));
}

function defaultForType(type: DataType): number | string | boolean {
  if (type === "Integer") return 0;
  if (type === "Boolean") return false;
  return "";
}

function buildArgs(
  def: Event | null | undefined,
  existing?: Argument[],
): Argument[] {
  if (!def) return [];
  return def.params.map((param) => {
    const found = existing?.find((a) => a.name === param.name);
    if (
      found &&
      (found.kind === "literal" ||
        (found.kind === "variable" &&
          storyVariables.some(
            (v) => v.name === found.value && v.type === param.type,
          )))
    ) {
      return { ...found };
    }
    return {
      name: param.name,
      kind: "literal",
      value: defaultForType(param.type),
    };
  });
}

function onEventSelect(name: string | null) {
  eventName.value = name;
  const def = events.find((e) => e.name === name) ?? null;
  args.value = buildArgs(def);
}

function onEventCreated(newEvent: Event) {
  events.push(newEvent);
  eventName.value = newEvent.name;
  args.value = buildArgs(newEvent);
}

function setArgKind(arg: Argument, kind: "literal" | "variable") {
  if (arg.kind === kind) return;
  arg.kind = kind;
  const type = paramType(arg.name);
  if (kind === "variable") {
    const opts = type ? variableOptionsFor(type) : [];
    arg.value = opts[0]?.value ?? "";
  } else {
    arg.value = type ? defaultForType(type) : "";
  }
}

watch(isOpen, (open) => {
  if (!open) return;
  const n: AnyStoryNode = storyNodes[props.eventNodeId];
  if (n?.type === "event") {
    node.value = n;

    eventName.value = n.event ?? null;
    const def = events.find((e) => e.name === n.event) ?? null;
    args.value = buildArgs(def, n.args);
    targetId.value = n.targetId ?? null;
  }
});

function save(): boolean {
  const targetNode: AnyStoryNode = storyNodes[props.eventNodeId];
  if (!targetNode) {
    displayError(t("nodeEditor.errors.nodeMissing", { id: props.eventNodeId }));
    return false;
  }

  if (!eventName.value) {
    displayError(t("eventEditor.errors.noEvent"));
    return false;
  }

  for (const arg of args.value) {
    const type = paramType(arg.name);
    if (arg.kind === "literal") {
      if (
        type === "Integer" &&
        (arg.value === "" || isNaN(Number(arg.value)))
      ) {
        displayError(t("computed.args.errors.notNumber", { param: arg.name }));
        return false;
      }
    } else {
      if (!arg.value || arg.value === "") {
        displayError(t("computed.args.errors.noVariable", { param: arg.name }));
        return false;
      }
    }
  }

  updateEventNode();
  emit("onsave", props.eventNodeId);
  isOpen.value = false;

  return true;
}

function close(): void {
  isOpen.value = false;
}

function updateEventNode() {
  const n = storyNodes[props.eventNodeId] as EventNode;
  n.event = eventName.value!;
  n.args = args.value.map((arg) => {
    const type = paramType(arg.name);
    if (arg.kind === "literal" && type === "Integer") {
      return { ...arg, value: Number(arg.value) };
    }
    return { ...arg };
  });
  n.targetId = targetId.value;
}
</script>
