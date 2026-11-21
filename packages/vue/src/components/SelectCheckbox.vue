<script setup lang="ts">
import { nextTick, useTemplateRef, watchEffect } from 'vue';
import IconCheck from './icons/IconCheck.vue';
import IconDash from './icons/IconDash.vue';

/** The row and "select all" checkbox. `null` shows the dash for a partly selected page. */
const props = defineProps<{ checked: boolean | null; label: string; allowIndeterminate?: boolean }>();
const emit = defineEmits<{ change: [checked: boolean] }>();
const input = useTemplateRef<HTMLInputElement>('input');

const sync = (): void => {
    if (!input.value) return;
    input.value.indeterminate = props.checked === null;
    input.value.checked = props.checked === true;
};
watchEffect(sync, { flush: 'post' });

const onChange = (event: Event): void => {
    emit('change', (event.target as HTMLInputElement).checked);
    // If the table didn't change (for example, an empty page), show its state again.
    void nextTick(sync);
};
</script>

<template>
    <div class="bh-checkbox">
        <input ref="input" type="checkbox" :aria-label="label" @click.stop @change="onChange" />
        <div>
            <IconCheck class="bh-check" />
            <IconDash v-if="allowIndeterminate" class="bh-indeterminate" />
        </div>
    </div>
</template>
