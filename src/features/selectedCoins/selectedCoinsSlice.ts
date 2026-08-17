import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export interface SelectedCoin {
  id: string;
  symbol: string;
  name: string;
}

interface SelectedCoinsState {
  items: SelectedCoin[];
}

interface ReplaceCoinPayload {
  removeCoinId: string;
  newCoin: SelectedCoin;
}

function loadSelectedCoins(): SelectedCoin[] {
  try {
    const savedCoins = localStorage.getItem("selectedCoins");

    if (!savedCoins) {
      return [];
    }

    const parsedCoins = JSON.parse(savedCoins) as SelectedCoin[];

    return parsedCoins.slice(0, 5);
  } catch {
    return [];
  }
}

const initialState: SelectedCoinsState = {
  items: loadSelectedCoins(),
};

const selectedCoinsSlice = createSlice({
  name: "selectedCoins",
  initialState,
  reducers: {
    addCoin: (
      state,
      action: PayloadAction<SelectedCoin>,
    ) => {
      const coinAlreadySelected = state.items.some(
        (coin) => coin.id === action.payload.id,
      );

      if (
        !coinAlreadySelected &&
        state.items.length < 5
      ) {
        state.items.push(action.payload);
      }
    },

    removeCoin: (
      state,
      action: PayloadAction<string>,
    ) => {
      state.items = state.items.filter(
        (coin) => coin.id !== action.payload,
      );
    },

    replaceCoin: (
      state,
      action: PayloadAction<ReplaceCoinPayload>,
    ) => {
      const { removeCoinId, newCoin } =
        action.payload;

      const coinIndex = state.items.findIndex(
        (coin) => coin.id === removeCoinId,
      );

      const newCoinAlreadySelected =
        state.items.some(
          (coin) => coin.id === newCoin.id,
        );

      if (
        coinIndex !== -1 &&
        !newCoinAlreadySelected
      ) {
        state.items[coinIndex] = newCoin;
      }
    },

    clearSelectedCoins: (state) => {
      state.items = [];
    },
  },
});

export const {
  addCoin,
  removeCoin,
  replaceCoin,
  clearSelectedCoins,
} = selectedCoinsSlice.actions;

export default selectedCoinsSlice.reducer;