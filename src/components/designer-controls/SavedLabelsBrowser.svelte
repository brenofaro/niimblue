<script lang="ts">
  import type { ExportedLabelTemplate, LabelProps } from "$/types";
  import { tr } from "$/utils/i18n";
  import MdIcon from "$/components/basic/MdIcon.svelte";
  import { browserInfo } from "$/utils/browser.svelte";
  import ModalBackdrop from "$/components/basic/ModalBackdrop.svelte";

  interface Props {
    onItemClicked: (index: number) => void;
    onItemDelete: (index: number) => void;
    onItemExport: (index: number) => void;
    labels: ExportedLabelTemplate[];
    selectedIndex?: number;
    search?: string;
    class?: string;
  }

  let {
    class: className = "",
    onItemClicked,
    onItemDelete,
    onItemExport,
    labels,
    selectedIndex = -1,
    search = "",
  }: Props = $props();

  let deleteIndex = $state<number>(-1);
  let menuIndex = $state<number>(-1);
  let longPressTimer: ReturnType<typeof setTimeout> | null = null;

  /** Ignore case and accents when searching */
  const normalize = (value: string) =>
    value
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .toLocaleLowerCase()
      .trim();

  const matches = (item: ExportedLabelTemplate) => normalize(item.title ?? "").includes(normalize(search));

  let noResults = $derived(labels.length > 0 && !labels.some(matches));

  /** Height of the preview area in pixels */
  const PREVIEW_HEIGHT = 112;

  /** Keep label proportions: fill the card width, but do not exceed the preview area height */
  const sheetStyle = ({ size }: LabelProps): string => {
    const maxWidth = Math.round((PREVIEW_HEIGHT * size.width) / size.height);

    return `width: min(100%, ${maxWidth}px); aspect-ratio: ${size.width} / ${size.height};`;
  };

  const onCardKeyDown = (e: KeyboardEvent, idx: number) => {
    // ignore Tab and keys coming from the nested action buttons
    if (e.target !== e.currentTarget || (e.key !== "Enter" && e.key !== " ")) return;

    e.preventDefault();
    onItemClicked(idx);
  };

  const deleteConfirmed = (e: Event, idx: number) => {
    e.stopPropagation();
    deleteIndex = -1;
    menuIndex = -1;
    onItemDelete(idx);
  };

  const deleteRejected = (e: Event) => {
    e.stopPropagation();
    deleteIndex = -1;
  };

  const deleteRequested = (e: Event, idx: number) => {
    e.stopPropagation();
    deleteIndex = idx;
  };

  const exportRequested = (e: Event, idx: number) => {
    e.stopPropagation();
    menuIndex = -1;
    onItemExport(idx);
  };

  const startLongPress = (e: TouchEvent, idx: number) => {
    if (!browserInfo.isMobile) return;

    longPressTimer = setTimeout(() => {
      menuIndex = idx;
    }, 500);
  };

  const cancelLongPress = () => {
    if (longPressTimer) {
      clearTimeout(longPressTimer);
      longPressTimer = null;
    }
  };

  const closeMenu = () => {
    menuIndex = -1;
    deleteIndex = -1;
  };
</script>

<div class="labels-browser border rounded {className}">
  <div class="labels-list overflow-y-auto p-2 gap-2">
    {#each labels as item, idx (item.id ?? item.timestamp)}
      <div
        role="button"
        class="label-card border rounded flex-column {selectedIndex === idx ? 'selected border-primary' : ''}"
        class:d-flex={matches(item)}
        class:d-none={!matches(item)}
        tabindex="0"
        aria-pressed={selectedIndex === idx}
        oncontextmenu={(e) => e.preventDefault()}
        onkeydown={(e) => onCardKeyDown(e, idx)}
        onclick={() => onItemClicked(idx)}
        ontouchstart={(e) => startLongPress(e, idx)}
        ontouchend={cancelLongPress}
        ontouchmove={cancelLongPress}
        ontouchcancel={cancelLongPress}>
        <div class="preview d-flex justify-content-center align-items-center p-2" style="height: {PREVIEW_HEIGHT + 16}px;">
          <div class="sheet print-start-{item.label.printDirection}" style={sheetStyle(item.label)}>
            {#if item.thumbnailBase64}
              <img class="thumbnail" src={item.thumbnailBase64} alt="thumbnail" />
            {/if}
          </div>
        </div>

        <div class="card-info d-flex align-items-center gap-1 border-top px-2 py-1">
          <span class="title flex-grow-1 small" title={item.title}>{item.title}</span>

          {#if !browserInfo.isMobile}
            <div class="buttons d-flex flex-shrink-0">
              <button
                class="btn btn-sm text-primary-emphasis"
                onclick={(e) => exportRequested(e, idx)}
                title={$tr("params.saved_labels.save.json")}>
                <MdIcon icon="download" />
              </button>

              {#if deleteIndex === idx}
                <button
                  class="btn btn-sm btn-danger"
                  onclick={(e) => deleteConfirmed(e, idx)}
                  title={$tr("params.label.delete.confirm")}>
                  <MdIcon icon="delete" />
                </button>
                <button
                  class="btn btn-sm text-success"
                  onclick={(e) => deleteRejected(e)}
                  title={$tr("params.label.delete.cancel")}>
                  <MdIcon icon="close" />
                </button>
              {:else}
                <button
                  class="btn btn-sm text-danger-emphasis"
                  onclick={(e) => deleteRequested(e, idx)}
                  title={$tr("params.label.delete")}>
                  <MdIcon icon="delete" />
                </button>
              {/if}
            </div>
          {/if}
        </div>
      </div>
    {/each}
  </div>

  {#if noResults}
    <div class="no-results text-secondary">{$tr("params.saved_labels.search.empty")}</div>
  {/if}

  {#if browserInfo.isMobile && menuIndex >= 0}
    <div class="popup-layer">
      <ModalBackdrop onClicked={closeMenu}/>

      <div class="popup bg-body border rounded shadow">
        <button class="btn w-100" onclick={(e) => exportRequested(e, menuIndex)}>
          <MdIcon icon="download" />
          {$tr("params.saved_labels.save.json")}
        </button>

        {#if deleteIndex === menuIndex}
          <button class="btn w-100 text-danger" onclick={(e) => deleteConfirmed(e, menuIndex)}>
            <MdIcon icon="delete" />
            {$tr("params.label.delete.confirm")}
          </button>
          <button class="btn w-100" onclick={deleteRejected}>
            <MdIcon icon="close" />
            {$tr("params.label.delete.cancel")}
          </button>
        {:else}
          <button class="btn w-100 text-danger" onclick={(e) => deleteRequested(e, menuIndex)}>
            <MdIcon icon="delete" />
            {$tr("params.label.delete")}
          </button>
        {/if}
      </div>
    </div>
  {/if}
</div>

<style>
  .labels-browser {
    max-width: 100%;
    position: relative;
    overflow: hidden;
  }

  .labels-list {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
    align-content: start;
    min-height: 200px;
    /* fill the screen, leaving room for the rest of the dialog */
    max-height: max(200px, calc(100vh - 340px));
  }

  @media (max-width: 576px) {
    .labels-list {
      grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
    }
  }

  .no-results {
    position: absolute;
    top: 1rem;
    width: 100%;
    text-align: center;
  }

  .label-card {
    min-width: 0;
    overflow: hidden;
    cursor: pointer;
  }

  .label-card:hover {
    background-color: var(--bs-tertiary-bg);
  }

  .label-card.selected {
    box-shadow: 0 0 0 2px var(--bs-primary);
  }

  .preview {
    background-color: var(--bs-secondary-bg);
  }

  .sheet {
    background-color: white;
  }

  .sheet.print-start-left {
    border-left: 2px solid #ff4646;
  }

  .sheet.print-start-top {
    border-top: 2px solid #ff4646;
  }

  .thumbnail {
    display: block;
    width: 100%;
    height: 100%;
  }

  .card-info {
    flex-grow: 1;
    min-height: 48px;
  }

  .title {
    min-width: 0;
    overflow: hidden;
    overflow-wrap: anywhere;
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
  }

  .buttons > button {
    padding: 2px 4px;
  }

  .popup-layer {
    position: absolute;
    inset: 0;
    z-index: 10;
    pointer-events: none;
  }

  .popup {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    min-width: 160px;
    padding: 8px;
    display: flex;
    flex-direction: column;
    gap: 4px;
    pointer-events: auto;
  }
</style>
