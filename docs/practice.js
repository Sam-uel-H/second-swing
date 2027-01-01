// Keep this copy in sync with example.json so file:// and offline browsers need no fetch.
function practiceFile(){
  return {
    "format": "swing-1",
    "synthetic": true,
    "series": 1,
    "totals": {
      "completed": 7,
      "ambiguous": 1,
      "noKill": 0,
      "opponentFirst": 1,
      "discarded": 0,
      "maps": 1
    },
    "rows": [
      {
        "map": "Canyon",
        "side": "defender",
        "game": 1,
        "round": 1,
        "first": 12000,
        "next": "opener",
        "ms": 1600,
        "distance": null,
        "later": null,
        "cast": true,
        "ref": "123456",
        "series": 1
      },
      {
        "map": "Canyon",
        "side": "defender",
        "game": 1,
        "round": 2,
        "first": 12000,
        "next": "teammate",
        "ms": 1600,
        "distance": null,
        "later": 2830,
        "cast": false,
        "ref": "123456",
        "series": 1
      },
      {
        "map": "Canyon",
        "side": "defender",
        "game": 1,
        "round": 3,
        "first": 12000,
        "next": "opener",
        "ms": 3000,
        "distance": null,
        "later": null,
        "cast": true,
        "ref": "123456",
        "series": 1
      },
      {
        "map": "Canyon",
        "side": "defender",
        "game": 1,
        "round": 4,
        "first": 12000,
        "next": "teammate",
        "ms": 3001,
        "distance": null,
        "later": null,
        "cast": false,
        "ref": "123456",
        "series": 1
      },
      {
        "map": "Canyon",
        "side": "defender",
        "game": 1,
        "round": 5,
        "first": 12000,
        "next": "follow",
        "ms": 740,
        "distance": null,
        "later": null,
        "cast": true,
        "ref": "123456",
        "series": 1
      }
    ]
  }
}
