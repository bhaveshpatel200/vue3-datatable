<script setup lang="ts">
import type { Cleanup } from '@bhplugin/datatable-core';
import { onBeforeUnmount, onMounted, useTemplateRef } from 'vue';

/**
 * An empty element handed to a plugin. The table owns the element; the plugin owns what's inside.
 * Mounting runs in the browser only, never during server rendering.
 */
const props = defineProps<{ tag: 'div' | 'span'; name: string; mount: (element: HTMLElement) => Cleanup }>();
const element = useTemplateRef<HTMLElement>('element');
let cleanup: Cleanup | undefined;

onMounted(() => {
    if (!element.value) return;
    try {
        cleanup = props.mount(element.value);
    } catch (error) {
        console.error(`[@bhplugin/vue3-datatable] The plugin "${props.name}" failed to mount.`, error);
    }
});
onBeforeUnmount(() => {
    try {
        cleanup?.();
    } catch (error) {
        console.error(`[@bhplugin/vue3-datatable] The plugin "${props.name}" failed to clean up.`, error);
    }
});
</script>

<template>
    <component :is="tag" ref="element" :data-bh-plugin="name" />
</template>
