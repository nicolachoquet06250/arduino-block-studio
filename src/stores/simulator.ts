import { ref } from 'vue'
import { defineStore } from 'pinia'
import { matrixPatterns, normalizeGrid } from '@/data/matrixPatterns'
import type { Block } from '@/types/blocks'

export const useSimulatorStore = defineStore('simulator', () => {
  const running = ref(false)
  const potValue = ref(512)
  const led13 = ref(false)
  const led9 = ref(0)
  const servoAngle = ref(0)
  const servoMoved = ref(false)
  const matrixName = ref('Éteinte')
  const matrix = ref<number[]>(Array(64).fill(0))
  const serialLines = ref<string[]>(['[Console Série connectée]'])
  function reset() {
    led13.value = false
    led9.value = 0
    servoAngle.value = 0
    servoMoved.value = false
    matrix.value = Array(64).fill(0)
    matrixName.value = 'Éteinte'
  }
  function appendSerial(text: string) {
    serialLines.value.push(text)
    // Prevent unbounded growth in long-running sessions.
    if (serialLines.value.length > 250) serialLines.value.shift()
  }
  function clearSerial() { serialLines.value = [] }
  function execute(block: Block) {
    const f = block.fields
    switch (block.key) {
      case 'digital_write':
        if (Number(f.pin) === 13) led13.value = f.state === 'HIGH'
        if (Number(f.pin) === 9) led9.value = f.state === 'HIGH' ? 255 : 0
        break
      case 'analog_write':
        if (Number(f.pin) === 9) led9.value = Math.max(0, Math.min(255, Number(f.val)))
        break
      case 'serial_print':
        appendSerial(String(f.msg ?? '').replaceAll('{A0}', String(potValue.value)))
        break
      case 'servo_write':
        servoMoved.value = true
        servoAngle.value = Math.max(0, Math.min(180, Number(f.angle)))
        break
      case 'matrix_draw':
        matrixName.value = String(f.pattern ?? 'Vide')
        matrix.value = [...(matrixPatterns[matrixName.value] ?? matrixPatterns.Vide!)]
        break
      case 'matrix_custom':
        matrixName.value = String(f.name ?? 'MonMotif')
        matrix.value = normalizeGrid(f.grid)
        break
    }
  }
  return { running, potValue, led13, led9, servoAngle, servoMoved, matrixName, matrix, serialLines, reset, appendSerial, clearSerial, execute }
})
