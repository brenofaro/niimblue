<script lang="ts">
  import type { LabelProps } from "$/types";
  import { CustomCanvas } from "$/fabric-object/custom_canvas";
  import { loadedFonts } from "$/stores/app";
  import { canvasPreprocess, firstCsvRow, hasTemplates } from "$/utils/canvas_preprocess";
  import { tr } from "$/utils/i18n";
  import { onDestroy } from "svelte";

  interface Props {
    canvas: CustomCanvas;
    labelProps: LabelProps;
    csvEnabled: boolean;
    csvData: string;
    zoom: number;
  }

  let { canvas, labelProps, csvEnabled, csvData, zoom }: Props = $props();

  /** Wait for the editing to pause before rendering */
  const RENDER_DELAY_MS = 150;

  let image = $state<string>("");
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** Used to drop results of outdated renders */
  let revision = 0;

  const render = async () => {
    const currentRevision = ++revision;

    if (!hasTemplates(canvas)) {
      image = "";
      return;
    }

    const tempCanvas = new CustomCanvas(undefined, {
      width: labelProps.size.width,
      height: labelProps.size.height,
    });

    try {
      tempCanvas.setHighlightMirror(false);
      tempCanvas.setLabelProps(labelProps);
      await tempCanvas.loadFromJSON(canvas.toJSON());
      canvasPreprocess(tempCanvas, csvEnabled ? firstCsvRow(csvData) : undefined);
      await tempCanvas.createMirroredObjects();
      tempCanvas.renderAll();

      if (currentRevision === revision) {
        image = tempCanvas.toDataURL({ format: "png", multiplier: 1 });
      }
    } catch (e) {
      console.error("Live preview error:", e);
    } finally {
      tempCanvas.dispose();
    }
  };

  const scheduleRender = () => {
    clearTimeout(timer);
    timer = setTimeout(render, RENDER_DELAY_MS);
  };

  // the editor canvas is redrawn on every change
  $effect(() => canvas.on("after:render", scheduleRender));

  // these changes do not always redraw the editor canvas
  $effect(() => {
    void [labelProps, csvEnabled, csvData, $loadedFonts];
    scheduleRender();
  });

  onDestroy(() => {
    clearTimeout(timer);
    revision++;
  });
</script>

{#if image}
  <div class="live-preview d-flex flex-column align-items-center mb-3">
    <div class="small text-secondary mb-1">
      {$tr("editor.live_preview")}
      {#if csvEnabled}
        {$tr("editor.live_preview.csv_row")}
      {/if}
    </div>
    <img src={image} alt={$tr("editor.live_preview")} style="width: {labelProps.size.width * zoom}px;" />
  </div>
{/if}

<style>
  img {
    max-width: 100%;
    image-rendering: pixelated;
    background-color: rgba(60, 55, 63, 0.5);
  }
</style>
