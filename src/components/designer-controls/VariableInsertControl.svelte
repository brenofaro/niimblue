<script lang="ts">
  import { tr } from "$/utils/i18n";
  import MdIcon from "$/components/basic/MdIcon.svelte";

  interface Props {
    onInsert: (value: string) => void;
    onHelpRequested: () => void;
  }

  let { onInsert, onHelpRequested }: Props = $props();

  const insertDateTime = (format?: string) => {
    onInsert(format ? `{dt|${format}}` : "{dt}");
  };
</script>

<div class="btn-group btn-group-sm" role="group" title={$tr("params.variables.insert")}>
  <button class="btn btn-sm btn-secondary dropdown-toggle" data-bs-toggle="dropdown" data-bs-auto-close="outside">
    <MdIcon icon="data_object" />
  </button>

  <div class="dropdown-menu px-2">
    <div class="d-flex gap-1 flex-wrap">
      <button class="btn btn-secondary btn-sm" onclick={() => insertDateTime()}>
        <MdIcon icon="calendar_today" />
        {$tr("params.variables.insert.datetime")}
      </button>
      <button class="btn btn-secondary btn-sm" onclick={() => insertDateTime("YYYY-MM-DD")}>
        <MdIcon icon="calendar_today" />
        {$tr("params.variables.insert.date")}
      </button>
      <button class="btn btn-secondary btn-sm" onclick={() => insertDateTime("HH:mm:ss")}>
        <MdIcon icon="schedule" />
        {$tr("params.variables.insert.time")}
      </button>
    </div>

    <button class="btn btn-sm btn-outline-secondary w-100 mt-1" onclick={onHelpRequested}>
      <MdIcon icon="help" />
      {$tr("params.variables.help.title")}
    </button>
  </div>
</div>
