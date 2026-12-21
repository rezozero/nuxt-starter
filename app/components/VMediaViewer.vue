<script lang="ts" setup>
import type { VCarousel } from '#components'
import { useEventListener } from '@vueuse/core'
import { isVideo } from '~/utils/roadiz/document'

const id = useId()

const theme = 'dark'

const { themeClass } = useThemeProvider({ preferredTheme: theme })

const { documents, slideIndex, close } = useMediaViewer()

const carousel = ref<InstanceType<typeof VCarousel> | null>(null)

// The shared index only gives the slide to open on, the carousel then owns it
const initialIndex = slideIndex.value
const currentIndex = computed(() => carousel.value?.currentIndex ?? initialIndex)

useEventListener('keyup', onKeyPressed)

function onKeyPressed(event: KeyboardEvent) {
    if (event.key === 'Escape') close()
    // The focused carousel already scrolls with the arrow keys
    else if (event.target instanceof Node && carousel.value?.list?.contains(event.target)) return
    else if (event.key === 'ArrowLeft') carousel.value?.triggerPrev()
    else if (event.key === 'ArrowRight') carousel.value?.triggerNext()
}

const copyrightContent = computed(() => {
    return documents.value?.[currentIndex.value]?.copyright
})

const description = computed(() => {
    return documents.value?.[currentIndex.value]?.description
})

// Playback controls exposed by each slide media (`VRoadizMedia`)
type PlayableMediaRef = { play?: () => void, pause?: () => void }

const mediaRefs: (PlayableMediaRef | null)[] = []

function setMediaRef(element: unknown, index: number) {
    mediaRefs[index] = element as PlayableMediaRef | null
}

// pause the video of the slide left
watch(currentIndex, (_index, oldIndex) => mediaRefs[oldIndex]?.pause?.())

const root = ref<HTMLDialogElement | null>(null)

onMounted(() => {
    root.value?.showModal()
    if (initialIndex > 0) carousel.value?.scrollToIndex(initialIndex, 'instant')
})

onBeforeUnmount(() => {
    root.value?.close()
})
</script>

<template>
    <dialog
        :id="id"
        ref="root"
        :class="[$style.root, description && $style['root--with-description'], themeClass]"
    >
        <VButton
            :class="$style.close"
            icon-name="cross-small"
            emphasis="low"
            @click="close"
        />
        <VCarouselControls
            v-if="documents?.length && documents.length > 1"
            :disabled-prev="!carousel?.canPrev"
            :disabled-next="!carousel?.canNext"
            :total-indexes="carousel?.snapCount"
            :current-index="carousel?.currentIndex"
            :class="$style.controls"
            :theme="theme"
            @prev="carousel?.triggerPrev()"
            @next="carousel?.triggerNext()"
        />
        <VCarousel
            v-if="documents?.length"
            ref="carousel"
            :class="$style.carousel"
        >
            <template #default="{ itemClass }">
                <li
                    v-for="(document, documentIndex) in documents"
                    :key="document['@id']"
                    :class="[itemClass, $style.slide]"
                >
                    <VRoadizMedia
                        :ref="(element) => setMediaRef(element, documentIndex)"
                        :class="[$style.media, isVideo(document) && $style['media--video']]"
                        :document="document"
                        :image="{
                            sizes: 'sm:100vw xs:100vw md:90vw lg:90vw vl:90vw xl:90vw xxl:90vw hd:90vw qhd:90vw',
                        }"
                        :video="{
                            hideThumbnail: true,
                            autoplay: currentIndex === documentIndex,
                            muted: currentIndex !== documentIndex,
                            playsinline: true,
                        }"
                    />
                    <div
                        v-if="document.description"
                        :class="$style.description"
                    >
                        <VClampedText
                            :content="document.description"
                            :lines="1"
                        />
                    </div>
                </li>
            </template>
        </VCarousel>
        <VCopyright
            v-if="copyrightContent"
            :class="$style.copyright"
            :content="copyrightContent"
            :container="'#' + id"
        />
    </dialog>
</template>

<style lang="scss" module>
@use "assets/scss/mixins/theme" as *;
@use "assets/scss/mixins/include-media" as *;

.root {
    --v-img-height: #{calc(100% - #{px-to-rem(262)})};

    position: fixed;
    z-index: 101;
    display: flex;
    max-width: 100%;
    height: 100%;
    max-height: 100%;
    flex-direction: column;
    padding: var(--gutter);
    border: none;
    background-color: var(--surface-light-primary);
    color: var(--content-on_light-primary);
    inset: 0;

    @include theme-variants($match: 'surface-' 'content-' 'line-' 'anchor-');

    &::after {
        position: absolute;
        z-index: -1;
        background-color: var(--surface-light-primary);
        content: '';
        inset: 0;
    }

    @include media('>=lg') {
        padding: 0 calc((100vw - var(--gutter) * 4) / 12 + var(--gutter) * 2);
    }
}

.close {
    position: absolute;
    z-index: 2;
    top: px-to-rem(16);
    right: var(--gutter);

    @include media('>=lg') {
        top: px-to-rem(24);
        right: px-to-rem(24);
    }
}

.carousel {
    --v-carousel-list-height: 100%;
    --v-carousel-item-width: calc(100vw - var(--gutter) * 2);
    --v-carousel-item-height: 100%;
    --v-carousel-gap: var(--gutter);

    overflow: hidden;
    height: 100%;

    @include media('>=lg') {
        --v-carousel-item-width: calc((100vw - var(--gutter) * 4) * 10 / 12);
        --v-carousel-gap: calc(#{flex-grid(1, 12, 'vw', true)} + var(--gutter) * 3);
    }
}

.slide {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: px-to-rem(24);
    padding-block: px-to-rem(130);

    // style iframe for audio
    > iframe {
        width: 100%;
        height: auto;
        max-height: 100%;
    }
}

.media {
    z-index: 1;
    display: flex;
    width: auto;
    max-width: 100%;
    height: 100%;
    max-height: 100%;
    align-items: center;
    object-fit: contain;
    -webkit-user-drag: none;
    user-select: none;

    &--video {
        width: 100%;
    }
}

.description {
    position: absolute;
    z-index: 1;
    bottom: px-to-rem(32);
    left: 0;
    width: 100%;
    text-align: center;

    > div:first-child * {
        opacity: 0.8;
    }

    p {
        padding: 0;
    }
}

.controls {
    position: absolute;
    inset: 0;
    transform: initial;

    > div {
        position: absolute;
        top: px-to-rem(28);
        left: 50%;
        transform: translateX(-50%);

        @include media('>=md') {
            top: px-to-rem(34);
        }
    }

    > button {
        display: none;

        @include media('>=lg') {
            position: absolute;
            top: 50%;
            display: block;
            transform: translateY(-50%);

            &:first-of-type {
                left: var(--gutter);
            }

            &:last-of-type {
                right: var(--gutter);
            }
        }
    }
}

.copyright {
    --v-copyright-right: #{px-to-rem(20)};
    --v-copyright-bottom: #{px-to-rem(26)};

    @include media('>=md') {
        --v-copyright-right: #{px-to-rem(32)};
        --v-copyright-bottom: #{px-to-rem(32)};
    }
}
</style>
