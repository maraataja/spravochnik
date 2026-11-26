import type { ThemeRegistrationRaw } from "@shikijs/core";

type Tones = {
  base: string;
  keyword: string;
  string: string;
  number: string;
  fn: string;
  type: string;
  tag: string;
  attr: string;
  prop: string;
  punct: string;
  comment: string;
  bg: string;
};

// Монохромная палитра: различия строятся на тоне, начертании (жирный/курсив) и подчёркивании
function theme(
  name: string,
  type: "light" | "dark",
  t: Tones,
): ThemeRegistrationRaw {
  return {
    name,
    type,
    colors: { "editor.background": t.bg, "editor.foreground": t.base },
    tokenColors: [
      { settings: { foreground: t.base } },
      {
        scope: ["comment", "punctuation.definition.comment", "string.comment"],
        settings: { foreground: t.comment, fontStyle: "italic" },
      },
      {
        scope: [
          "keyword",
          "keyword.control",
          "storage",
          "storage.type",
          "storage.modifier",
          "keyword.operator.new",
          "keyword.operator.expression",
          "constant.language",
          "variable.language",
        ],
        settings: { foreground: t.keyword, fontStyle: "bold" },
      },
      {
        scope: [
          "keyword.operator",
          "keyword.operator.assignment",
          "keyword.operator.arithmetic",
          "keyword.operator.comparison",
          "keyword.operator.relational",
          "keyword.operator.ternary",
          "punctuation",
          "meta.brace",
          "punctuation.separator",
          "punctuation.terminator",
          "punctuation.accessor",
        ],
        settings: { foreground: t.punct },
      },
      {
        scope: [
          "string",
          "string.quoted",
          "string.template",
          "punctuation.definition.string",
          "string.regexp",
          "string.unquoted",
        ],
        settings: { foreground: t.string },
      },
      {
        scope: [
          "constant.numeric",
          "constant.character",
          "constant.other",
          "support.constant",
          "constant.language.boolean",
        ],
        settings: { foreground: t.number },
      },
      {
        scope: [
          "entity.name.function",
          "support.function",
          "variable.function",
          "meta.function-call entity.name.function",
        ],
        settings: { foreground: t.fn },
      },
      {
        scope: [
          "entity.name.type",
          "entity.name.class",
          "support.class",
          "support.type",
          "entity.other.inherited-class",
          "meta.type",
          "entity.name.namespace",
        ],
        settings: { foreground: t.type, fontStyle: "italic" },
      },
      {
        scope: [
          "entity.name.tag",
          "meta.tag",
          "punctuation.definition.tag",
          "support.class.component",
        ],
        settings: { foreground: t.tag, fontStyle: "bold" },
      },
      {
        scope: ["entity.other.attribute-name", "meta.attribute"],
        settings: { foreground: t.attr, fontStyle: "italic" },
      },
      {
        scope: [
          "variable.other.property",
          "variable.other.object.property",
          "meta.object-literal.key",
          "support.type.property-name",
          "support.variable.property",
          "support.type.vendored.property-name",
          "meta.property-name",
        ],
        settings: { foreground: t.prop },
      },
      {
        scope: [
          "entity.other.attribute-name.class.css",
          "entity.other.attribute-name.id.css",
          "meta.selector",
        ],
        settings: { foreground: t.keyword },
      },
      {
        scope: ["markup.heading", "markup.bold"],
        settings: { foreground: t.keyword, fontStyle: "bold" },
      },
      { scope: ["markup.italic"], settings: { fontStyle: "italic" } },
      {
        scope: ["markup.inserted"],
        settings: { foreground: t.keyword, fontStyle: "bold" },
      },
      {
        scope: ["markup.deleted"],
        settings: { foreground: t.comment, fontStyle: "strikethrough" },
      },
      {
        scope: ["invalid"],
        settings: { foreground: t.keyword, fontStyle: "underline" },
      },
    ],
  } as unknown as ThemeRegistrationRaw;
}

export const milkTheme = theme("milk", "light", {
  base: "#2b2d30",
  keyword: "#0e0f10",
  string: "#707275",
  number: "#4d4f52",
  fn: "#1d1f21",
  type: "#3c3e41",
  tag: "#0e0f10",
  attr: "#53555a",
  prop: "#44464a",
  punct: "#8c8d8f",
  comment: "#9a9b98",
  bg: "#efece3",
});

export const graphiteTheme = theme("graphite", "dark", {
  base: "#d6d2c8",
  keyword: "#f7f4ec",
  string: "#a09e97",
  number: "#c1beb5",
  fn: "#e9e5db",
  type: "#cdc9bf",
  tag: "#f7f4ec",
  attr: "#b4b1a8",
  prop: "#c4c1b8",
  punct: "#7f7e79",
  comment: "#6c6b67",
  bg: "#121315",
});
