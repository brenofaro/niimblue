<script lang="ts">
  import AppModal from "$/components/basic/AppModal.svelte";
  import { firstCsvRow, resolveTemplate } from "$/utils/canvas_preprocess";
  import { tr, type TranslationKey } from "$/utils/i18n";
  import { onDestroy, onMount } from "svelte";

  interface Props {
    onInsert: (value: string) => void;
    csvEnabled: boolean;
    csvData: string;
    onClose?: () => void;
  }

  let { onInsert, csvEnabled, csvData, onClose }: Props = $props();

  type Example = { code: string; tip: TranslationKey };

  const EXAMPLES: { title: TranslationKey; items: Example[] }[] = [
    {
      title: "params.variables.help.group.date",
      items: [
        { code: "{dt}", tip: "params.variables.help.tip.default" },
        { code: "{dt|DD/MM/YYYY}", tip: "params.variables.help.tip.date_long" },
        { code: "{dt|DD/MM/YY}", tip: "params.variables.help.tip.date_short" },
        { code: "{dt|YYYY-MM-DD}", tip: "params.variables.help.tip.date_iso" },
        { code: "{dt|HH:mm}", tip: "params.variables.help.tip.time" },
        { code: "{dt|HH:mm:ss}", tip: "params.variables.help.tip.time_seconds" },
      ],
    },
    {
      title: "params.variables.help.group.offset",
      items: [
        { code: "{dt+7d|DD/MM/YYYY}", tip: "params.variables.help.tip.add_days" },
        { code: "{dt+2w|DD/MM/YYYY}", tip: "params.variables.help.tip.add_weeks" },
        { code: "{dt+3M|DD/MM/YYYY}", tip: "params.variables.help.tip.add_months" },
        { code: "{dt+1y|DD/MM/YYYY}", tip: "params.variables.help.tip.add_years" },
        { code: "{dt-1d|DD/MM/YYYY}", tip: "params.variables.help.tip.subtract" },
        { code: "{dt+2h|HH:mm}", tip: "params.variables.help.tip.add_hours" },
      ],
    },
  ];

  const UNITS: [string, TranslationKey][] = [
    ["y", "params.variables.help.unit.year"],
    ["M", "params.variables.help.unit.month"],
    ["w", "params.variables.help.unit.week"],
    ["d", "params.variables.help.unit.day"],
    ["h", "params.variables.help.unit.hour"],
    ["m", "params.variables.help.unit.minute"],
    ["s", "params.variables.help.unit.second"],
  ];

  const FORMATS = ["DD", "D", "MM", "M", "MMM", "MMMM", "YY", "YYYY", "ddd", "dddd", "HH", "mm", "ss"];

  let modalRef: AppModal;
  let testInput = $state<string>("{dt+1y|DD/MM/YYYY}");
  /** Refreshed periodically, so the time examples stay current */
  let tick = $state<number>(0);
  let timer: ReturnType<typeof setInterval> | undefined;

  let row = $derived(firstCsvRow(csvData));
  let columns = $derived(Object.keys(row ?? {}).filter((name) => name !== "$times"));

  const resolve = (value: string) => {
    void tick; // re-evaluate on every tick
    return resolveTemplate(value, csvEnabled ? row : undefined);
  };

  const insert = (value: string) => {
    onInsert(value);
    modalRef.hide();
  };

  onMount(() => {
    timer = setInterval(() => tick++, 1000);
  });

  onDestroy(() => clearInterval(timer));
</script>

{#snippet example(code: string, tip: string)}
  <div class="example d-flex align-items-center gap-2 border-top py-2">
    <div class="flex-grow-1 min-w-0">
      <div class="d-flex flex-wrap align-items-center column-gap-2">
        <code>{code}</code>
        <span class="text-secondary">→</span>
        <strong class="result">{resolve(code)}</strong>
      </div>
      <div class="small text-secondary">{tip}</div>
    </div>
    <button class="btn btn-sm btn-outline-secondary flex-shrink-0" onclick={() => insert(code)}>
      {$tr("params.variables.help.insert")}
    </button>
  </div>
{/snippet}

<AppModal title={$tr("params.variables.help.title")} {onClose} bind:this={modalRef} size="lg">
  <div class="mb-3">{$tr("params.variables.help.intro")}</div>

  <label class="form-label fw-bold" for="variable-test">{$tr("params.variables.help.test")}</label>
  <div class="input-group input-group-sm mb-1">
    <input id="variable-test" class="form-control font-monospace" type="text" bind:value={testInput} />
    <button class="btn btn-secondary" onclick={() => insert(testInput)} disabled={!testInput}>
      {$tr("params.variables.help.insert")}
    </button>
  </div>
  <div class="test-result border rounded p-2 mb-3">{resolve(testInput)}</div>

  {#each EXAMPLES as group (group.title)}
    <h2 class="fs-6 mt-3">{$tr(group.title)}</h2>
    {#each group.items as item (item.code)}
      {@render example(item.code, $tr(item.tip))}
    {/each}
  {/each}

  <h2 class="fs-6 mt-3">{$tr("params.variables.help.group.units")}</h2>
  <div class="d-flex flex-wrap column-gap-3 small">
    {#each UNITS as [unit, name] (unit)}
      <span><code>{unit}</code> {$tr(name)}</span>
    {/each}
  </div>
  <div class="small text-secondary">{$tr("params.variables.help.tip.units")}</div>

  <h2 class="fs-6 mt-3">{$tr("params.variables.help.group.format")}</h2>
  <div class="d-flex flex-wrap column-gap-3 small">
    {#each FORMATS as format (format)}
      <span><code>{format}</code> {resolve(`{dt|${format}}`)}</span>
    {/each}
  </div>
  <div class="small text-secondary">{$tr("params.variables.help.tip.format")}</div>

  <h2 class="fs-6 mt-3">{$tr("params.variables.help.group.csv")}</h2>
  <div class="small text-secondary mb-1">{$tr("params.variables.help.tip.csv")}</div>
  {#if !csvEnabled}
    <div class="small text-warning">{$tr("params.variables.help.csv_disabled")}</div>
  {/if}
  {#each columns as name (name)}
    {@render example(`{${name}}`, $tr("params.variables.help.tip.csv_column"))}
  {/each}
</AppModal>

<style>
  .min-w-0 {
    min-width: 0;
  }

  .result,
  .test-result {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }

  .test-result {
    min-height: 2.5rem;
  }
</style>
