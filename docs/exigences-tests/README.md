---
id: "GUIDE-EXIGENCES-TESTS"
titre: "Registre des exigences de tests"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Registre des exigences de tests

## Contexte

Traçabilité de tous les tests unitaires, intégration et E2E écrits pour ArduinoBlock Studio.

## Objectifs

Fournir un fichier Markdown autonome par cas de test, relié à son exigence et à son fichier source.

## Description

Chaque fichier ci-dessous répertorie un seul cas, son objectif, le test associé et sa commande de validation. Les suites résident exclusivement dans `tests/unit/`, `tests/components/` et `tests/e2e/`, exécutées respectivement par `npm run test:unit`, `npm run test:components` et `npm run test:e2e`. **188 exigences** sont inscrites (tests paramétrés déployés par jeu de données).

- [E2E-D01 — desktop preserves three visible original panels and hides drawer controls](e2e-d01-desktop-preserves-three-visible-original-panels-.md) — [`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts)
- [E2E-D02 — initial Blink workspace contains exactly seven blocks](e2e-d02-initial-blink-workspace-contains-exactly-seven-b.md) — [`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts)
- [E2E-D03 — category filter shows only matrix blocks](e2e-d03-category-filter-shows-only-matrix-blocks.md) — [`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts)
- [E2E-D04 — clicking a palette card creates a block](e2e-d04-clicking-a-palette-card-creates-a-block.md) — [`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts)
- [E2E-D05 — clearing removes blocks and updates the counter](e2e-d05-clearing-removes-blocks-and-updates-the-counter.md) — [`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts)
- [E2E-D06 — examples menu replaces the workspace with servo program](e2e-d06-examples-menu-replaces-the-workspace-with-servo-.md) — [`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts)
- [E2E-D07 — simulation can be started and stopped](e2e-d07-simulation-can-be-started-and-stopped.md) — [`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts)
- [E2E-D08 — generated Arduino code contains Blink setup and loop](e2e-d08-generated-arduino-code-contains-blink-setup-and-.md) — [`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts)
- [E2E-D09 — sketch can be downloaded as an ino file](e2e-d09-sketch-can-be-downloaded-as-an-ino-file.md) — [`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts)
- [E2E-D10 — add-child modal inserts a nested statement](e2e-d10-add-child-modal-inserts-a-nested-statement.md) — [`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts)
- [E2E-D11 — removing a block updates count](e2e-d11-removing-a-block-updates-count.md) — [`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts)
- [E2E-D12 — HTML5 drag from palette inserts block in empty workspace](e2e-d12-html5-drag-from-palette-inserts-block-in-empty-w.md) — [`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts)
- [E2E-D13 — HTML5 drag can nest a statement inside setup](e2e-d13-html5-drag-can-nest-a-statement-inside-setup.md) — [`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts)
- [E2E-D14 — custom LED matrix pixels can be toggled and reset](e2e-d14-custom-led-matrix-pixels-can-be-toggled-and-rese.md) — [`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts)
- [E2E-D15 — palette maintains semantic colors of each block family](e2e-d15-palette-maintains-semantic-colors-of-each-block-.md) — [`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts)
- [E2E-R01 — viewport has no horizontal overflow and shows the original header](e2e-r01-viewport-has-no-horizontal-overflow-and-shows-th.md) — [`tests/e2e/responsive.spec.ts`](../../tests/e2e/responsive.spec.ts)
- [E2E-R02 — both original sidebars start collapsed](e2e-r02-both-original-sidebars-start-collapsed.md) — [`tests/e2e/responsive.spec.ts`](../../tests/e2e/responsive.spec.ts)
- [E2E-R03 — left drawer opens and closes without changing its category UI](e2e-r03-left-drawer-opens-and-closes-without-changing-it.md) — [`tests/e2e/responsive.spec.ts`](../../tests/e2e/responsive.spec.ts)
- [E2E-R04 — right drawer exposes the simulator and code tabs](e2e-r04-right-drawer-exposes-the-simulator-and-code-tabs.md) — [`tests/e2e/responsive.spec.ts`](../../tests/e2e/responsive.spec.ts)
- [E2E-R05 — opening right drawer closes left drawer](e2e-r05-opening-right-drawer-closes-left-drawer.md) — [`tests/e2e/responsive.spec.ts`](../../tests/e2e/responsive.spec.ts)
- [E2E-R06 — Escape collapses any open drawer](e2e-r06-escape-collapses-any-open-drawer.md) — [`tests/e2e/responsive.spec.ts`](../../tests/e2e/responsive.spec.ts)
- [E2E-R07 — tapping palette block adds one block and closes drawer](e2e-r07-tapping-palette-block-adds-one-block-and-closes-.md) — [`tests/e2e/responsive.spec.ts`](../../tests/e2e/responsive.spec.ts)
- [E2E-R08 — sidebars open and close without clearing the workspace](e2e-r08-sidebars-open-and-close-without-clearing-the-wor.md) — [`tests/e2e/responsive.spec.ts`](../../tests/e2e/responsive.spec.ts)
- [E2E-R09 — code generation works through the right drawer](e2e-r09-code-generation-works-through-the-right-drawer.md) — [`tests/e2e/responsive.spec.ts`](../../tests/e2e/responsive.spec.ts)
- [E2E-R10 — simulation can run with sidebars folded](e2e-r10-simulation-can-run-with-sidebars-folded.md) — [`tests/e2e/responsive.spec.ts`](../../tests/e2e/responsive.spec.ts)
- [E2E-R11 — workspace remains readable after adding blocks on mobile](e2e-r11-workspace-remains-readable-after-adding-blocks-o.md) — [`tests/e2e/responsive.spec.ts`](../../tests/e2e/responsive.spec.ts)
- [E2E-T01 — native touch-drag from palette creates block in empty canvas](e2e-t01-native-touch-drag-from-palette-creates-block-in-.md) — [`tests/e2e/touch.spec.ts`](../../tests/e2e/touch.spec.ts)
- [E2E-T02 — native touch-drag adds instruction inside setup](e2e-t02-native-touch-drag-adds-instruction-inside-setup.md) — [`tests/e2e/touch.spec.ts`](../../tests/e2e/touch.spec.ts)
- [E2E-T03 — native touch-drag moves existing block inside loop](e2e-t03-native-touch-drag-moves-existing-block-inside-lo.md) — [`tests/e2e/touch.spec.ts`](../../tests/e2e/touch.spec.ts)
- [E2E-T04 — cancelling touch-drag outside canvas preserves program](e2e-t04-cancelling-touch-drag-outside-canvas-preserves-p.md) — [`tests/e2e/touch.spec.ts`](../../tests/e2e/touch.spec.ts)
- [E2E-T05 — a simple tap does not duplicate a block](e2e-t05-a-simple-tap-does-not-duplicate-a-block.md) — [`tests/e2e/touch.spec.ts`](../../tests/e2e/touch.spec.ts)
- [TEST-U032 — emits a minimal complete sketch](test-u032-emits-a-minimal-complete-sketch.md) — [`tests/unit/arduinoCode.test.ts`](../../tests/unit/arduinoCode.test.ts)
- [TEST-U033 — preserves execution order and nesting in Blink](test-u033-preserves-execution-order-and-nesting-in-blink.md) — [`tests/unit/arduinoCode.test.ts`](../../tests/unit/arduinoCode.test.ts)
- [TEST-U034 — includes Servo support with an attached instance for the correct pin](test-u034-includes-servo-support-with-an-attached-instance.md) — [`tests/unit/arduinoCode.test.ts`](../../tests/unit/arduinoCode.test.ts)
- [TEST-U035 — creates matrix helper constants as top-level declarations](test-u035-creates-matrix-helper-constants-as-top-level-dec.md) — [`tests/unit/arduinoCode.test.ts`](../../tests/unit/arduinoCode.test.ts)
- [TEST-U036 — uses unique identifiers for similarly named custom matrix blocks](test-u036-uses-unique-identifiers-for-similarly-named-cust.md) — [`tests/unit/arduinoCode.test.ts`](../../tests/unit/arduinoCode.test.ts)
- [TEST-U037 — translates dynamic {A0} labels to analogRead calls and escapes text](test-u037-translates-dynamic-a0-labels-to-analogread-calls.md) — [`tests/unit/arduinoCode.test.ts`](../../tests/unit/arduinoCode.test.ts)
- [TEST-U038 — sanitizes C++ identifiers, including names starting with numbers](test-u038-sanitizes-c-identifiers-including-names-starting.md) — [`tests/unit/arduinoCode.test.ts`](../../tests/unit/arduinoCode.test.ts)
- [TEST-U039 — mounts the complete application and loads Blink on mount](test-u039-mounts-the-complete-application-and-loads-blink-.md) — [`tests/components/components.test.ts`](../../tests/components/components.test.ts)
- [TEST-U040 — adds blocks through the palette and updates generated code](test-u040-adds-blocks-through-the-palette-and-updates-gene.md) — [`tests/components/components.test.ts`](../../tests/components/components.test.ts)
- [TEST-U041 — filters the palette by category](test-u041-filters-the-palette-by-category.md) — [`tests/components/components.test.ts`](../../tests/components/components.test.ts)
- [TEST-U042 — toggles independent LED matrix pixels](test-u042-toggles-independent-led-matrix-pixels.md) — [`tests/components/components.test.ts`](../../tests/components/components.test.ts)
- [TEST-U043 — opens the add-child dialog](test-u043-opens-the-add-child-dialog.md) — [`tests/components/components.test.ts`](../../tests/components/components.test.ts)
- [TEST-U044 — preserves the semantic colors of all 11 block types](test-u044-preserves-the-semantic-colors-of-all-11-block-ty.md) — [`tests/components/components.test.ts`](../../tests/components/components.test.ts)
- [TEST-U045 — keeps the original workspace structure with CSS Modules](test-u045-keeps-the-original-workspace-structure-with-css-.md) — [`tests/components/components.test.ts`](../../tests/components/components.test.ts)
- [TEST-U046 — declares SFC CSS Modules for every Vue component](test-u046-declares-sfc-css-modules-for-every-vue-component.md) — [`tests/components/cssModules.test.ts`](../../tests/components/cssModules.test.ts)
- [TEST-U047 — uses a shared semantic CSS Module for every Arduino block family](test-u047-uses-a-shared-semantic-css-module-for-every-ardu.md) — [`tests/components/cssModules.test.ts`](../../tests/components/cssModules.test.ts)
- [TEST-U048 — spaces cards and navigation buttons through local CSS Modules](test-u048-spaces-cards-and-navigation-buttons-through-loca.md) — [`tests/components/cssModules.test.ts`](../../tests/components/cssModules.test.ts)
- [TEST-U049 — adds horizontal spacing between icons and labels in both right sidebar tabs](test-u049-adds-horizontal-spacing-between-icons-and-labels.md) — [`tests/components/cssModules.test.ts`](../../tests/components/cssModules.test.ts)
- [TEST-U050 — spaces icons and labels within header buttons, and the two brand blocks](test-u050-spaces-icons-and-labels-within-header-buttons-an.md) — [`tests/components/cssModules.test.ts`](../../tests/components/cssModules.test.ts)
- [TEST-U051 — spaces elements inside palette cards, workspace blocks and simulator cards](test-u051-spaces-elements-inside-palette-cards-workspace-b.md) — [`tests/components/cssModules.test.ts`](../../tests/components/cssModules.test.ts)
- [TEST-U052 — does not require Tailwind, PostCSS or Autoprefixer in the app package](test-u052-does-not-require-tailwind-postcss-or-autoprefixe.md) — [`tests/components/cssModules.test.ts`](../../tests/components/cssModules.test.ts)
- [TEST-U053 — sets onboard and external LEDs](test-u053-sets-onboard-and-external-leds.md) — [`tests/unit/simulator.test.ts`](../../tests/unit/simulator.test.ts)
- [TEST-U054 — renders a preset pattern and a custom grid](test-u054-renders-a-preset-pattern-and-a-custom-grid.md) — [`tests/unit/simulator.test.ts`](../../tests/unit/simulator.test.ts)
- [TEST-U055 — replaces sensor placeholders in serial output](test-u055-replaces-sensor-placeholders-in-serial-output.md) — [`tests/unit/simulator.test.ts`](../../tests/unit/simulator.test.ts)
- [TEST-U056 — resets transient state but preserves potentiometer input](test-u056-resets-transient-state-but-preserves-potentiomet.md) — [`tests/unit/simulator.test.ts`](../../tests/unit/simulator.test.ts)
- [TEST-U057 — loads the complete blink example recursively](test-u057-loads-the-complete-blink-example-recursively.md) — [`tests/unit/workspace.test.ts`](../../tests/unit/workspace.test.ts)
- [TEST-U058 — creates a block with independent default field arrays](test-u058-creates-a-block-with-independent-default-field-a.md) — [`tests/unit/workspace.test.ts`](../../tests/unit/workspace.test.ts)
- [TEST-U059 — changes fields and counts children](test-u059-changes-fields-and-counts-children.md) — [`tests/unit/workspace.test.ts`](../../tests/unit/workspace.test.ts)
- [TEST-U060 — moves a block between the root and a nested container](test-u060-moves-a-block-between-the-root-and-a-nested-cont.md) — [`tests/unit/workspace.test.ts`](../../tests/unit/workspace.test.ts)
- [TEST-U061 — reorders siblings precisely](test-u061-reorders-siblings-precisely.md) — [`tests/unit/workspace.test.ts`](../../tests/unit/workspace.test.ts)
- [TEST-U062 — blocks circular parenting and invalid destinations](test-u062-blocks-circular-parenting-and-invalid-destinatio.md) — [`tests/unit/workspace.test.ts`](../../tests/unit/workspace.test.ts)
- [TEST-U063 — removes all nested blocks and clears the workspace](test-u063-removes-all-nested-blocks-and-clears-the-workspa.md) — [`tests/unit/workspace.test.ts`](../../tests/unit/workspace.test.ts)
- [TEST-U064 — loads example blink](test-u064-loads-example-blink.md) — [`tests/unit/workspace.test.ts`](../../tests/unit/workspace.test.ts)
- [TEST-U065 — loads example potentiometer](test-u065-loads-example-potentiometer.md) — [`tests/unit/workspace.test.ts`](../../tests/unit/workspace.test.ts)
- [TEST-U066 — loads example matrix](test-u066-loads-example-matrix.md) — [`tests/unit/workspace.test.ts`](../../tests/unit/workspace.test.ts)
- [TEST-U067 — loads example buzzer](test-u067-loads-example-buzzer.md) — [`tests/unit/workspace.test.ts`](../../tests/unit/workspace.test.ts)
- [TEST-U068 — loads example serial](test-u068-loads-example-serial.md) — [`tests/unit/workspace.test.ts`](../../tests/unit/workspace.test.ts)

- [TEST-U069 — composable: only exposes trash near clear button while moving an existing block](test-u069-composable-only-exposes-trash-near-clear-button.md) — [`tests/unit/composables.test.ts`](../../tests/unit/composables.test.ts)
- [TEST-U070 — composable: drops only inside trash and removes only the dragged block](test-u070-composable-drops-only-inside-trash-and-removes-o.md) — [`tests/unit/composables.test.ts`](../../tests/unit/composables.test.ts)
- [TEST-U071 — composable: missing button and invalid identifiers never remove another block](test-u071-composable-missing-button-and-invalid-identifier.md) — [`tests/unit/composables.test.ts`](../../tests/unit/composables.test.ts)
- [TEST-U072 — composable: palette HTML5 drag writes payload, and drop inserts a block](test-u072-composable-palette-html5-drag-writes-payload-and.md) — [`tests/unit/composables.test.ts`](../../tests/unit/composables.test.ts)
- [TEST-U073 — composable: rejects invalid HTML5 payload and reports failed circular drops](test-u073-composable-rejects-invalid-html5-payload-and-rep.md) — [`tests/unit/composables.test.ts`](../../tests/unit/composables.test.ts)
- [TEST-U074 — composable: moving before one second cancels activation without modifying workspace or scroll](test-u074-composable-moving-before-one-second-cancels-acti.md) — [`tests/unit/composables.test.ts`](../../tests/unit/composables.test.ts)
- [TEST-U075 — composable: long press activates after one second then touch drop inserts one block](test-u075-composable-long-press-activates-after-one-second.md) — [`tests/unit/composables.test.ts`](../../tests/unit/composables.test.ts)
- [TEST-U076 — composable: touch cancellation after long press leaves the block tree unchanged](test-u076-composable-touch-cancellation-after-long-press-l.md) — [`tests/unit/composables.test.ts`](../../tests/unit/composables.test.ts)
- [TEST-U077 — composable: drag rejection of a nested container keeps parent unchanged](test-u077-composable-drag-rejection-of-a-nested-container.md) — [`tests/unit/composables.test.ts`](../../tests/unit/composables.test.ts)
- [TEST-U078 — composable: notifications automatically disappear after three seconds](test-u078-composable-notifications-automatically-disappear.md) — [`tests/unit/composables.test.ts`](../../tests/unit/composables.test.ts)
- [TEST-U079 — composable: disposal cancels scheduled dismissal](test-u079-composable-disposal-cancels-scheduled-dismissal.md) — [`tests/unit/composables.test.ts`](../../tests/unit/composables.test.ts)
- [TEST-U080 — composable: copying C++ code announces success](test-u080-composable-copying-c-code-announces-success.md) — [`tests/unit/composables.test.ts`](../../tests/unit/composables.test.ts)
- [TEST-U081 — composable: clipboard rejection surfaces an error instead of throwing](test-u081-composable-clipboard-rejection-surfaces-an-error.md) — [`tests/unit/composables.test.ts`](../../tests/unit/composables.test.ts)
- [TEST-U082 — composable: downloading ino revokes the Blob URL](test-u082-composable-downloading-ino-revokes-the-blob-url.md) — [`tests/unit/composables.test.ts`](../../tests/unit/composables.test.ts)
- [TEST-U083 — composable: executes setup immediately and loop on scheduled ticks](test-u083-composable-executes-setup-immediately-and-loop-o.md) — [`tests/unit/composables.test.ts`](../../tests/unit/composables.test.ts)
- [TEST-U084 — composable: delay uses its millisecond duration and pauses next instruction](test-u084-composable-delay-uses-its-millisecond-duration-a.md) — [`tests/unit/composables.test.ts`](../../tests/unit/composables.test.ts)
- [TEST-U085 — composable: empty program polls without hardware execution](test-u085-composable-empty-program-polls-without-hardware.md) — [`tests/unit/composables.test.ts`](../../tests/unit/composables.test.ts)
- [TEST-U086 — composable: changes to workspace restart running simulation](test-u086-composable-changes-to-workspace-restart-running.md) — [`tests/unit/composables.test.ts`](../../tests/unit/composables.test.ts)
- [E2E-D16 — an existing block exposes temporary trash zone and drops to delete](e2e-d16-an-existing-block-exposes-temporary-trash-zone-a.md) — [`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts)
- [E2E-D17 — dragging a new block from palette never offers trash deletion](e2e-d17-dragging-a-new-block-from-palette-never-offers-t.md) — [`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts)
- [E2E-T06 — swiping block palette immediately scrolls instead of starting drag](e2e-t06-swiping-block-palette-immediately-scrolls-instea.md) — [`tests/e2e/touch.spec.ts`](../../tests/e2e/touch.spec.ts)
- [E2E-T07 — native long-press drag of existing block deletes only on trash release](e2e-t07-native-long-press-drag-of-existing-block-deletes.md) — [`tests/e2e/touch.spec.ts`](../../tests/e2e/touch.spec.ts)

- [TEST-U087 — component: drawers open, switch and close through overlay and Escape](test-u087-component-drawers-open-switch-and-close-throu.md) — [`tests/components/interactions.test.ts`](../../tests/components/interactions.test.ts)
- [TEST-U088 — component: loading another example updates blocks and closes menu](test-u088-component-loading-another-example-updates-blo.md) — [`tests/components/interactions.test.ts`](../../tests/components/interactions.test.ts)
- [TEST-U089 — component: header simulation and clear buttons change state](test-u089-component-header-simulation-and-clear-buttons.md) — [`tests/components/interactions.test.ts`](../../tests/components/interactions.test.ts)
- [TEST-U090 — component: add child modal inserts statement and closes](test-u090-component-add-child-modal-inserts-statement-a.md) — [`tests/components/interactions.test.ts`](../../tests/components/interactions.test.ts)
- [TEST-U091 — component: number fields clamp inputs and serial text updates the model](test-u091-component-number-fields-clamp-inputs-and-seri.md) — [`tests/components/interactions.test.ts`](../../tests/components/interactions.test.ts)
- [TEST-U092 — component: select fields retain numeric option types](test-u092-component-select-fields-retain-numeric-option.md) — [`tests/components/interactions.test.ts`](../../tests/components/interactions.test.ts)
- [TEST-U093 — component: serial console scrolls to latest line after reactive update](test-u093-component-serial-console-scrolls-to-latest-li.md) — [`tests/components/interactions.test.ts`](../../tests/components/interactions.test.ts)
- [TEST-U094 — component: root HTML5 drop inserts an instruction](test-u094-component-root-html5-drop-inserts-an-instruct.md) — [`tests/components/interactions.test.ts`](../../tests/components/interactions.test.ts)
- [TEST-U095 — component: block dragover sets a visible hover marker](test-u095-component-block-dragover-sets-a-visible-hover.md) — [`tests/components/interactions.test.ts`](../../tests/components/interactions.test.ts)
- [TEST-U096 — component: trash drop removes selected block and preserves siblings](test-u096-component-trash-drop-removes-selected-block-a.md) — [`tests/components/interactions.test.ts`](../../tests/components/interactions.test.ts)

- [E2E-D18 — moving away from trash hides it without removing a block](e2e-d18-moving-away-from-trash-hides-it-without-removing-a-block.md) — [`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts)

- [UNIT-CONDITIONAL-11 — reorders consecutive else-if branches without splitting their chain](unit-conditional-11.md) — [`tests/unit/conditionalBlocks.test.ts`](../../tests/unit/conditionalBlocks.test.ts)
- [UNIT-CONDITIONAL-12 — moves an else-if to another conditional chain only at a valid sibling position](unit-conditional-12.md) — [`tests/unit/conditionalBlocks.test.ts`](../../tests/unit/conditionalBlocks.test.ts)
- [UNIT-CONDITIONAL-13 — collects unique declarations recursively and excludes usage or assignment blocks](unit-conditional-13.md) — [`tests/unit/conditionalBlocks.test.ts`](../../tests/unit/conditionalBlocks.test.ts)
- [UNIT-CONDITIONAL-14 — switches a usage block to a declared symbol and rejects arbitrary names](unit-conditional-14.md) — [`tests/unit/conditionalBlocks.test.ts`](../../tests/unit/conditionalBlocks.test.ts)
- [UNIT-CONDITIONAL-15 — rejects undeclared expression drops and prevents free reference edits](unit-conditional-15.md) — [`tests/unit/conditionalBlocks.test.ts`](../../tests/unit/conditionalBlocks.test.ts)
- [COMP-SYMBOL-01 — component: usage-mode variable selector lists only declared variable names](comp-symbol-01.md) — [`tests/components/interactions.test.ts`](../../tests/components/interactions.test.ts)
- [COMP-SYMBOL-02 — component: usage-mode constant selector lists only declared constants](comp-symbol-02.md) — [`tests/components/interactions.test.ts`](../../tests/components/interactions.test.ts)
- [COMP-SYMBOL-03 — component: reference chips choose declared symbols through a select only](comp-symbol-03.md) — [`tests/components/interactions.test.ts`](../../tests/components/interactions.test.ts)
- [COMP-SYMBOL-04 — component: no declared symbols disables usage and reference selectors](comp-symbol-04.md) — [`tests/components/interactions.test.ts`](../../tests/components/interactions.test.ts)

- [UNIT-CONDITIONAL-16 — selects only initialized variable names when switching to assignment](unit-conditional-16.md) — [`tests/unit/conditionalBlocks.test.ts`](../../tests/unit/conditionalBlocks.test.ts)
- [UNIT-CONDITIONAL-17 — disables assignment target when no variables are declared and restores initialization editing](unit-conditional-17.md) — [`tests/unit/conditionalBlocks.test.ts`](../../tests/unit/conditionalBlocks.test.ts)
- [COMP-SYMBOL-05 — component: assignment mode presents declared variables in a select and restores free initializations](comp-symbol-05.md) — [`tests/components/interactions.test.ts`](../../tests/components/interactions.test.ts)
- [COMP-SYMBOL-06 — component: assignment select is disabled when no other variable is declared](comp-symbol-06.md) — [`tests/components/interactions.test.ts`](../../tests/components/interactions.test.ts)
- [E2E-D19 — assignment variable offers only declared variables from the interface](e2e-d19.md) — [`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts)

- [UNIT-OP-01 — registers five arithmetic palette blocks with two numeric operands](unit-op-01.md) — [`tests/unit/operations.test.ts`](../../tests/unit/operations.test.ts)
- [UNIT-OP-02 — copies an operation into a value slot without moving its source](unit-op-02.md) — [`tests/unit/operations.test.ts`](../../tests/unit/operations.test.ts)
- [UNIT-OP-03 — inserts nested arithmetic and edits both operands](unit-op-03.md) — [`tests/unit/operations.test.ts`](../../tests/unit/operations.test.ts)
- [UNIT-OP-04 — accepts declared variables and constants as nested arithmetic operands](unit-op-04.md) — [`tests/unit/operations.test.ts`](../../tests/unit/operations.test.ts)
- [UNIT-OP-05 — generates arithmetic with precedence, parentheses, and numeric clamping](unit-op-05.md) — [`tests/unit/operations.test.ts`](../../tests/unit/operations.test.ts)
- [UNIT-OP-06 — makes divide and modulo by zero safe in generated C++](unit-op-06.md) — [`tests/unit/operations.test.ts`](../../tests/unit/operations.test.ts)
- [UNIT-OP-07 — computes addition subtraction multiplication division and modulo in the simulator](unit-op-07.md) — [`tests/unit/operations.test.ts`](../../tests/unit/operations.test.ts)
- [UNIT-OP-08 — evaluates nested arithmetic using current simulated variable values](unit-op-08.md) — [`tests/unit/operations.test.ts`](../../tests/unit/operations.test.ts)
- [UNIT-OP-09 — rejects invalid arithmetic drop locations or undefined symbol operands](unit-op-09.md) — [`tests/unit/operations.test.ts`](../../tests/unit/operations.test.ts)
- [UNIT-OP-10 — serializes arithmetic expressions in serial output and matrix index](unit-op-10.md) — [`tests/unit/operations.test.ts`](../../tests/unit/operations.test.ts)
- [COMP-OP-01 — component: arithmetic expression slot renders nested editable numeric inputs](comp-op-01.md) — [`tests/components/interactions.test.ts`](../../tests/components/interactions.test.ts)
- [COMP-OP-02 — component: nested arithmetic references keep declared variable selection locked](comp-op-02.md) — [`tests/components/interactions.test.ts`](../../tests/components/interactions.test.ts)
- [COMP-OP-03 — component: dropping an arithmetic block on a scalar input builds a nested editor](comp-op-03.md) — [`tests/components/interactions.test.ts`](../../tests/components/interactions.test.ts)
- [E2E-D20 — palette arithmetic block can be dropped into a value field and edited](e2e-d20.md) — [`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts)

- [UNIT-FN-01 — refuses duplicate parameter names and invalid function selection](unit-fn-01.md) — [`tests/unit/functions.test.ts`](../../tests/unit/functions.test.ts)
- [UNIT-FN-02 — keeps parameter references scoped through nested condition branches](unit-fn-02.md) — [`tests/unit/functions.test.ts`](../../tests/unit/functions.test.ts)
- [UNIT-FN-03 — selecting setup preserves function definitions and loading examples resets tabs](unit-fn-03.md) — [`tests/unit/functions.test.ts`](../../tests/unit/functions.test.ts)
- [UNIT-FN-04 — does not allow moving parameter declarations or function roots between containers](unit-fn-04.md) — [`tests/unit/functions.test.ts`](../../tests/unit/functions.test.ts)
- [UNIT-FN-05 — does not expose non-existent argument names as valid call fields](unit-fn-05.md) — [`tests/unit/functions.test.ts`](../../tests/unit/functions.test.ts)
- [UNIT-FN-06 — keeps the setup tab selected by default and manages unique function names](unit-fn-06.md) — [`tests/unit/functions.test.ts`](../../tests/unit/functions.test.ts)
- [UNIT-FN-07 — synchronizes function call arguments by stable parameter ids on add rename and remove](unit-fn-07.md) — [`tests/unit/functions.test.ts`](../../tests/unit/functions.test.ts)
- [UNIT-FN-08 — limits param and return to valid function scopes and removes calls when a function is deleted](unit-fn-08.md) — [`tests/unit/functions.test.ts`](../../tests/unit/functions.test.ts)
- [UNIT-FN-09 — copies a parameter as a value within its function and refuses foreign scopes](unit-fn-09.md) — [`tests/unit/functions.test.ts`](../../tests/unit/functions.test.ts)
- [UNIT-FN-10 — passes parameters into nested arithmetic and generated Arduino function signatures](unit-fn-10.md) — [`tests/unit/functions.test.ts`](../../tests/unit/functions.test.ts)
- [UNIT-FN-11 — switches a function call to a different signature with matching argument inputs](unit-fn-11.md) — [`tests/unit/functions.test.ts`](../../tests/unit/functions.test.ts)
- [UNIT-FN-12 — executes setup function calls with parameter values and stops at return](unit-fn-12.md) — [`tests/unit/functions.test.ts`](../../tests/unit/functions.test.ts)
- [UNIT-FN-13 — executes scheduled loop function calls without leaking parameter scopes](unit-fn-13.md) — [`tests/unit/functions.test.ts`](../../tests/unit/functions.test.ts)
- [COMP-FN-01 — component: function tabs preserve setup and rename or delete custom functions](comp-fn-01.md) — [`tests/components/interactions.test.ts`](../../tests/components/interactions.test.ts)
- [COMP-FN-02 — component: function call selector dynamically reflects the selected function parameters](comp-fn-02.md) — [`tests/components/interactions.test.ts`](../../tests/components/interactions.test.ts)
- [COMP-FN-03 — component: parameter used as a value displays its current declaration name](comp-fn-03.md) — [`tests/components/interactions.test.ts`](../../tests/components/interactions.test.ts)
- [E2E-D21 — setup tab remains while custom function tabs can be renamed and removed](e2e-d21.md) — [`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts)
- [E2E-D22 — function parameter declarations synchronize call arguments and generated C++](e2e-d22.md) — [`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts)
- [E2E-D23 — return and parameter value references are shown inside function tabs](e2e-d23.md) — [`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts)

- [E2E-R12 — tapping the active function tab renames it on tablet and mobile](e2e-r12.md) — [`tests/e2e/responsive.spec.ts`](../../tests/e2e/responsive.spec.ts)

- [UNIT-FN-14 — supports expanded Arduino parameter types in generated function signatures](unit-fn-14.md) — [`tests/unit/functions.test.ts`](../../tests/unit/functions.test.ts)
- [UNIT-FN-15 — rejects unsupported parameter types without changing declarations](unit-fn-15.md) — [`tests/unit/functions.test.ts`](../../tests/unit/functions.test.ts)
- [UNIT-FN-16 — uses implicit definition mode for direct parameter blocks and use mode in nested functions](unit-fn-16.md) — [`tests/unit/functions.test.ts`](../../tests/unit/functions.test.ts)
- [UNIT-FN-17 — accepts parameter references from palette and existing blocks in return values](unit-fn-17.md) — [`tests/unit/functions.test.ts`](../../tests/unit/functions.test.ts)
- [UNIT-FN-18 — lets a usage parameter switch among declared parameters without manual mode selection](unit-fn-18.md) — [`tests/unit/functions.test.ts`](../../tests/unit/functions.test.ts)
- [UNIT-FN-19 — accepts variable and constant references as return values](unit-fn-19.md) — [`tests/unit/functions.test.ts`](../../tests/unit/functions.test.ts)
- [UNIT-FN-20 — emits one explicit trailing return without a redundant fallback](unit-fn-20.md) — [`tests/unit/functions.test.ts`](../../tests/unit/functions.test.ts)
- [UNIT-FN-21 — keeps a fallback return when a conditional return can be skipped](unit-fn-21.md) — [`tests/unit/functions.test.ts`](../../tests/unit/functions.test.ts)
- [COMP-FN-05 — component: parameter definition offers Arduino types and nested usage selects declared parameters](comp-fn-05.md) — [`tests/components/interactions.test.ts`](../../tests/components/interactions.test.ts)
- [COMP-FN-06 — component: a return parameter reference uses a scoped selector](comp-fn-06.md) — [`tests/components/interactions.test.ts`](../../tests/components/interactions.test.ts)
- [E2E-D24 — parameter type selector drives Arduino signature and does not duplicate explicit return](e2e-d24.md) — [`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts)
- [E2E-D25 — palette parameter dropped onto return value becomes a scoped usage selector](e2e-d25.md) — [`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts)

- [UNIT-FN-22 — emits blueprint parameter names in function signatures and nested return expressions after rename](unit-fn-22.md) — [`tests/unit/functions.test.ts`](../../tests/unit/functions.test.ts)
- [UNIT-FN-23 — keeps identically named parameters scoped to each generated C++ function](unit-fn-23.md) — [`tests/unit/functions.test.ts`](../../tests/unit/functions.test.ts)
- [UNIT-FN-24 — rejects invalid C++ parameter identifiers and reserved Arduino or C++ names](unit-fn-24.md) — [`tests/unit/functions.test.ts`](../../tests/unit/functions.test.ts)
- [E2E-D26 — renaming a blueprint parameter updates generated C++ signature and return expression](e2e-d26.md) — [`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts)

- [UNIT-FN-VAL-01 — copies a function palette block as a value without creating a statement](unit-fn-val-01.md) — [`tests/unit/functionExpressions.test.ts`](../../tests/unit/functionExpressions.test.ts)
- [UNIT-FN-VAL-02 — copies an existing function call and preserves its argument values](unit-fn-val-02.md) — [`tests/unit/functionExpressions.test.ts`](../../tests/unit/functionExpressions.test.ts)
- [UNIT-FN-VAL-03 — allows a function return value in nested operations and another call argument](unit-fn-val-03.md) — [`tests/unit/functionExpressions.test.ts`](../../tests/unit/functionExpressions.test.ts)
- [UNIT-FN-VAL-04 — synchronizes function expression arguments when blueprint parameters change](unit-fn-val-04.md) — [`tests/unit/functionExpressions.test.ts`](../../tests/unit/functionExpressions.test.ts)
- [UNIT-FN-VAL-05 — updates generated expression calls when a function or parameter is renamed](unit-fn-val-05.md) — [`tests/unit/functionExpressions.test.ts`](../../tests/unit/functionExpressions.test.ts)
- [UNIT-FN-VAL-06 — clears function expressions when their referenced function is deleted](unit-fn-val-06.md) — [`tests/unit/functionExpressions.test.ts`](../../tests/unit/functionExpressions.test.ts)
- [UNIT-FN-VAL-07 — evaluates a function expression with scoped parameters in the simulator](unit-fn-val-07.md) — [`tests/unit/functionExpressions.test.ts`](../../tests/unit/functionExpressions.test.ts)
- [UNIT-FN-VAL-08 — evaluates nested returned function values and prevents unlimited recursion](unit-fn-val-08.md) — [`tests/unit/functionExpressions.test.ts`](../../tests/unit/functionExpressions.test.ts)
- [UNIT-FN-VAL-09 — accepts function expressions in return conditions and scalar fields](unit-fn-val-09.md) — [`tests/unit/functionExpressions.test.ts`](../../tests/unit/functionExpressions.test.ts)
- [COMP-FN-VAL-01 — component: function value drop renders a function selector with editable arguments](comp-fn-val-01.md) — [`tests/components/interactions.test.ts`](../../tests/components/interactions.test.ts)
- [COMP-FN-VAL-02 — component: function value switches between signatures without a manual mode](comp-fn-val-02.md) — [`tests/components/interactions.test.ts`](../../tests/components/interactions.test.ts)
- [COMP-FN-VAL-03 — component: function value can be nested inside arithmetic operand](comp-fn-val-03.md) — [`tests/components/interactions.test.ts`](../../tests/components/interactions.test.ts)
- [E2E-D27 — function block dropped on a value field exposes editable parameters and C++ result](e2e-d27.md) — [`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts)

## Contraintes et limites

Le registre est lié au code source ; exécuter les tests pour établir les résultats réels.

## Validation

Vérifier tous les fichiers par `npm run test:requirements:check`, puis lancer Vitest et Playwright.

## Références

[Tests unitaires](../../tests/) · [E2E](../../tests/e2e/) · [Template](../TEMPLATE.md)
