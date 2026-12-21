<script setup lang="ts">
const totalIndexes = 3
const index = ref(0)
</script>

<template>
    <NuxtStory>
        <NuxtStoryVariant title="default">
            <VCarouselControls
                :current-index="index"
                :total-indexes="totalIndexes"
                :disabled-prev="index === 0"
                :disabled-next="index === totalIndexes - 1"
                display-numbers
                @prev="index--"
                @next="index++"
            />
        </NuxtStoryVariant>
        <NuxtStoryVariant title="without numbers">
            <VCarouselControls
                :current-index="index"
                :total-indexes="totalIndexes"
                :disabled-prev="index === 0"
                :disabled-next="index === totalIndexes - 1"
                @prev="index--"
                @next="index++"
            />
        </NuxtStoryVariant>
    </NuxtStory>
</template>
