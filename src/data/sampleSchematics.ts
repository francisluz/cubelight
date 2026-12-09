/**
 * Two small sample schematics, embedded as base64 because an Entry app bundle
 * only takes web file types (no .litematic or .schem files).
 */
export const SAMPLE_SCHEMATICS = [
  {
    id: "blacksmith",
    title: "Medieval Blacksmith Forge",
    fileName: "medieval_blacksmith.litematic",
    specs: "15 × 15 × 13 · 773 blocks",
    base64: "H4sIAAAAAAACE8VVz0/bVhz/GENiQgDTZV2YmObsBBubYKq0tKeQMjQhMdGUVROX8OK8xFYcO7OdMHqyNl8mMamH9LYDUseRw6Qh7bBDDhOHHaoeqp65TJ20f2K895I40AioVKnv8PXz9+fn+3lfPycAGfEH1PVMxwYwJiO1YdpUd0nFXyU+6Zsmf0pA2aA+KROfKBj9mtQpZjdo2aQtYml5i+g1r276hrbmuFWqILbS9A3HxfjdZolaZtXwFUysUk93zYbPUta3zHqJup9WXFKnZc1rui2TpSpFqXaZsEiLaBWWdFHzfMemmm6YdZvuLWrfNamtG6Zd1XzXaVaNRY3YZa1MacOziE+1KilZVHMdp/KZjIkCrZqOfddp2j4AScbEluMTK285es0D5LGe5oFjNesUmKgnMPmlrVuOZ9rV++ZDKkP6HsC0DGkPwKQM6SF7BxKIi/xeAomIjQSUTcczWcPdWHRj0Y1loaOX5h7HDMd43yc+3SQW9X2aAJDuHcNkvXdkd4jpoqd+N1JXXeJ5xRLL0jer58wtavUtNyMLJ7xYck1GUc+eiuwOqRUbFrEHrANldadUsijP0TfPDU1e9HxiulGSmfMlLKfaN6Uj065h+rSoO7buUp8Ow1e1WOMNMgDgvQEADbep00sa6DqUHSei9Z3IXHKcmmdQqzIMt0Vsn7r2sDjTdexiiQz0OzUY1yLDwJYs4vnFStO1iT6UzoZjmZ5By8X+B9D3mh6YELtlWsMMu8Sn7iUsXTihDyOHfr2ib1qvOE4PImw09oYRUiZ2mVrsVkhiIhp2D8A/aviR+oMaZjJqqIYZJR9qTKrhKJcZRcjVDDdmlExXnRdSDcNzfnm1q35tP3ZnsC1eXX8kd76Fnj5Z3teB9bwapoGkGmpPAbqQiTUgL6wXloDZ9cKjEPi70A4zSqzQ/jWjrATtw4ySTwILSl7dAT7Pqz8CUvtQZ0kOF74CRGpcc+2f9nZygOzJb+yC6QCyjBiA2U6wBDBFAEwB+AVYArIdeSVgMUkmvkjusG7/fALEkin9/QDYgXSyvF/tV5m7LhzE8zdD4S0BaADj/CWXY3JE+KjMjxulDkaF4uDs8Yhb/wqA+Ag0APd+xiljxxDt3bnRPriqfq77DCDn+LU6BfzLSVYAljQHSBp3UYRnliMbAW6dcop4MCCt3QJwI3ZPIHsMcKh5lbe3zP0arI3rLSWvNvhmlHf9gdajKAKS4wqpEwvigqMcJ36AtNm1gEE72eI/kmWGrNtecFV9o/sceXxU235xfJTF2NzL28+BeXDyc8CY8JgXyE7Fz0rMlTjQDj+2FIBNrB+cIRNVmUK6/ZShSXyz/Yz5zb/E2CesTO0qXMdHRjeJQMb2A0AOIAlk8WgKT9GDBmQ3eVMcyCynRVrjyHiTtd40pI7wmouFDyLjA3oGJOhTxIHIfWSb4FCDLrIXx6yk/DGAwvH8f9t4Q0ucnsE5YsjERyaOiQGZv0DR+nPKQn4fS2Ng4t7cujhX++JiVLlMBzPHR7XtZ2A3JfhIcOek+Iyf4O0tqS2eO+fVqbcICVl+hMp17/7/AboXdk3PCwAA",
  },
  {
    id: "wizard-tower",
    title: "Arcane Wizard Tower",
    fileName: "arcane_wizard_tower.schem",
    specs: "13 × 13 × 22 · 742 blocks",
    base64: "H4sIAAAAAAACE9VWzY7bNhD+qJFkW443Xmu96aEtgj5Gb2l76KEpCqRojgItMbZgWRQkGvl5gAJ964KyJJJrO1hkvYtkDuT8z8fhiHaEyZt0I3Zc5Slh9I+om1yWADzC9Deu+KCZ/echeJtnaoOZh/B3ka83Crcewj9EudbaCOPXQvGMKz6G/yffCcSv6pSX4uXb/BOvs5d/y/eiHiN8tVcbWWPy634lijYPIfqLF0Ip8Zp/APAiwqhTEGa7vBRpzd+pn3leAwBhaXTrmjdNsipkugXACDfGtpOWySPcGlOjZCmSVZ2n20anJHxvjJUs8mYjsiQTomoKrgQAn/DCiq/qfSqSquBlmyBwQKVytSpEWwNA6ICSfGvCRk7SjNfbRNszKfVJx07gWhbZcJoJ4UcL8L6uCpE0iuelyJJ1wRudPSL8ZJzaXierYn/sOCXExnEl5bbZiOIdgGeE76wL2Am1+dioAcaMMLeOzcus0Ce+Ily7Jy7kGsBzJ9v7Ta5EksoyrUXb4rnTxEbwpOClErUeyWvCD1bKD3mWfxJZku5VksqqErpfC+eKdVP29QA1djCJMktqmQG4cfSm4NIBU+XlNqmE4oXu1y1GmPyiE+uvBLj6V88lmMfQEWMe60XGPCJizGt5OhBj2r8XPMO3nswIHjOCxzCYdHInGw6eHmM9GNbzLrazdAv4vt/ueuD9IAi02AqBJt/iO+m84MQ42dw6X0b+2B94Iv2NDXy3tC+FprCLsNZORydiQKE/8A+nJcZYWkDJBRraQOkEUDoG2sUgJH/gL0ETw9o9aGv0/bX7FnVAo+NeOzEg8kOro9MLYg6JrH4cXX0HtMMWHXc0dK+eQnokoBqnKTMajQagI02hLfTYbMGJgcZJeBSye+DO6LPD70F/zzMzlrbl7ozSRWd0as8onZlRC46++iuAIgvomRmli87o9Juf0XPvqIvtc+/oI86o9Ty1H8ap78dvBf+ExYm58Dv6XNPA98udbXDol5ktGMtxqJXb1PmyCZ0H8356grn++xV0+nY72OadQ7sHHdDgyOLEONncOk8I9PqJgC4fcPXLQVg+4OqX9/vD5PsW6/eis/UevjEcmPOCE4O7SU0dF8H9aWHYeLGIFwOvbbHt063ddjDZ68FkZTDZjM+FyMq20IVs/ckjtNoYT4HtXr2GDWARG5y6jTGeHts9UU++Lmzn6eZRsv4P9BkAD9IRAAA=",
  },
] as const;

export function sampleBuffer(base64: string): ArrayBuffer {
  const bin = atob(base64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out.buffer;
}
