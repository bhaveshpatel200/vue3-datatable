<script setup lang="ts">
import type { FilterCondition, FilterPatch, ResolvedColumn } from '@bhplugin/datatable-core';
import { computed, useTemplateRef } from 'vue';
import { useDebounce } from '../composables/use-debounce';
import { useTableContext } from '../context';
import { formatMessage } from '../messages';
import FilterMenu from './FilterMenu.vue';
import IconFilter from './icons/IconFilter.vue';

const DEBOUNCE_MS = 300;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const props = defineProps<{ column: ResolvedColumn }>();
const { table, view, messages, openFilter } = useTableContext();
const button = useTemplateRef<HTMLButtonElement>('button');

const filter = computed(() => {
    void view.state.value;
    return table.getFilter(props.column.field);
});
const title = computed(() => props.column.title || props.column.field);
const isOpen = computed(() => openFilter.value === props.column.field);

const apply = (patch: FilterPatch): void => {
    table.setFilter(props.column.field, patch, 'user');
};
const debounced = useDebounce(apply, DEBOUNCE_MS);

const onText = (event: Event): void => {
    debounced.run({ value: (event.target as HTMLInputElement).value.trim() });
};
const onNumber = (event: Event): void => {
    const raw = (event.target as HTMLInputElement).value;
    debounced.run({ value: raw === '' ? undefined : Number(raw) });
};
// Only complete dates count, so typing a year doesn't filter on "0002-…".
const onDate = (event: Event): void => {
    const raw = (event.target as HTMLInputElement).value;
    if (raw === '' || ISO_DATE.test(raw)) debounced.run({ value: raw === '' ? undefined : raw });
};
const onBoolean = (event: Event): void => {
    const raw = (event.target as HTMLSelectElement).value;
    apply({ value: raw === '' ? undefined : raw === 'true' });
    openFilter.value = undefined;
};

const toggleMenu = (): void => {
    openFilter.value = isOpen.value ? undefined : props.column.field;
};
const closeMenu = (returnFocus: boolean): void => {
    if (isOpen.value) openFilter.value = undefined;
    if (returnFocus) button.value?.focus();
};
const selectCondition = (condition: FilterCondition): void => {
    apply({ condition });
};
const booleanValue = computed(() => (typeof filter.value.value === 'boolean' ? String(filter.value.value) : ''));
</script>

<template>
    <div class="bh-filter">
        <input v-if="column.type === 'text'" :value="filter.value ?? ''" type="text" class="bh-form-control" :aria-label="formatMessage(messages.filterColumn, title)" @input="onText" />
        <input v-else-if="column.type === 'number'" :value="filter.value ?? ''" type="number" class="bh-form-control" :aria-label="formatMessage(messages.filterColumn, title)" @input="onNumber" />
        <input v-else-if="column.type === 'date'" :value="filter.value ?? ''" type="date" class="bh-form-control" :aria-label="formatMessage(messages.filterColumn, title)" @change="onDate" />
        <select v-else :value="booleanValue" class="bh-form-control" :aria-label="formatMessage(messages.filterColumn, title)" @change="onBoolean">
            <option value="">{{ messages.filterAll }}</option>
            <option value="true">{{ messages.filterTrue }}</option>
            <option value="false">{{ messages.filterFalse }}</option>
        </select>

        <button
            v-if="column.type !== 'boolean'"
            ref="button"
            type="button"
            aria-haspopup="menu"
            :aria-expanded="isOpen"
            :aria-label="formatMessage(messages.filterConditions, title)"
            @click.stop="toggleMenu"
        >
            <IconFilter class="bh-filter-icon" />
        </button>

        <FilterMenu
            v-if="isOpen"
            :conditions="table.getFilterConditions(column.field)"
            :active="filter.condition"
            :labels="messages.conditions"
            :label="formatMessage(messages.filterConditions, title)"
            @select="selectCondition"
            @close="closeMenu"
        />
    </div>
</template>
