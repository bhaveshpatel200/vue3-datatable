<script setup lang="ts">
import type { SortDirection } from '@bhplugin/datatable-core';

defineProps<{ direction: SortDirection | undefined }>();
</script>

<template>
    <span class="bh-sort">
        <svg width="16" height="16" viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <polygon points="3.11,6.25 10.89,6.25 7,1.75 " fill="currentColor" :class="{ 'bh-active': direction === 'asc' }"></polygon>
            <polygon points="7,12.25 10.89,7.75 3.11,7.75 " fill="currentColor" :class="{ 'bh-active': direction === 'desc' }"></polygon>
        </svg>
    </span>
</template>
