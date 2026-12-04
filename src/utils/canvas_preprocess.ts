import * as fabric from "fabric";
import { csvParse } from "d3-dsv";
import dayjs, { ManipulateType } from "dayjs";
import Barcode from "$/fabric-object/barcode";
import QRCode from "$/fabric-object/qrcode";
import { TextboxExt } from "$/fabric-object/textbox-ext";

const VARIABLE_TEMPLATE_RX = /{\s*(\$?\w+)(?:([+-])(\d+)([yMwdhms]))?\s*(?:\|\s*(.*?)\s*)?}/g;

export type Variables = Record<string, string>;

const DATE_DURATION_UNITS: Record<string, ManipulateType> = {
  y: "year",
  M: "month",
  w: "week",
  d: "day",
  h: "hour",
  m: "minute",
  s: "second",
};

const preprocessDateTime = (format?: string, sign?: string, amount?: string, unit?: string): string => {
  let date = dayjs();

  if (sign && amount && unit) {
    const durationUnit = DATE_DURATION_UNITS[unit];

    if (durationUnit) {
      const value = Number(amount) * (sign === "-" ? -1 : 1);
      date = date.add(value, durationUnit);
    }
  }

  return date.format(format ?? "YYYY-MM-DD HH:mm:ss");
};

const preprocessString = (input: string, variables?: Variables): string => {
  let result = input;
  let prev: string;
  let depth = 0;

  do {
    prev = result;
    result = result.replace(
      VARIABLE_TEMPLATE_RX,
      (source, key: string, sign?: string, amount?: string, unit?: string, format?: string) => {
        if (variables !== undefined && key in variables) {
          return variables[key];
        }
        if (key === "dt") {
          return preprocessDateTime(format, sign, amount, unit);
        }
        return source;
      },
    );
    depth++;
  } while (result !== prev && depth < 10);

  return result;
};

/** Preprocess all variable values so nested expressions become expanded. */
const preprocessVariables = (variables?: Variables): Variables | undefined => {
  if (!variables) {
    return undefined;
  }

  const resolved: Variables = {};
  for (const [key, value] of Object.entries(variables)) {
    resolved[key] = preprocessString(value, variables);
  }
  return resolved;
};

/** Replace text templates in a single string, the same way it is done before printing. */
export const resolveTemplate = (input: string, variables?: Variables): string => {
  return preprocessString(input, preprocessVariables(variables));
};

/** Values of the first CSV row which is going to be printed */
export const firstCsvRow = (csv: string): Variables | undefined => {
  const row = csvParse(csv).find((r) => r["$times"] !== "0");

  if (!row) {
    return undefined;
  }

  return Object.fromEntries(Object.entries(row).map(([k, v]) => [k, (v ?? "").replaceAll("\\n", "\n")]));
};

/** Whether some canvas object text contains templates */
export const hasTemplates = (canvas: fabric.Canvas): boolean => {
  return canvas.getObjects().some((obj) => {
    if (obj instanceof fabric.IText || obj instanceof QRCode || obj instanceof Barcode) {
      return (obj.text ?? "").search(VARIABLE_TEMPLATE_RX) !== -1;
    }
    return false;
  });
};

/** Replace text templates in some canvas objects. */
export const canvasPreprocess = (canvas: fabric.Canvas, variables?: Variables): void => {
  const processedVars = preprocessVariables(variables);

  canvas.forEachObject((obj: fabric.FabricObject) => {
    if (obj instanceof fabric.IText) {
      const text = preprocessString(obj.text ?? "", processedVars);

      if (obj instanceof TextboxExt && obj.fontAutoSize) {
        obj.setAndShrinkText(text, obj.width);
      } else {
        obj.set({ text });
      }

      return;
    }

    if (obj instanceof QRCode || obj instanceof Barcode) {
      obj.set({
        text: preprocessString(obj.text ?? "", processedVars),
      });
    }
  });
};
