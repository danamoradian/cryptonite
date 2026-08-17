import { configureStore } from "@reduxjs/toolkit";
import coinsReducer from "../features/coins/coinsSlice";
import coinDetailsReducer from "../features/coins/coinDetailsSlice";
import selectedCoinsReducer from "../features/selectedCoins/selectedCoinsSlice";

export const store = configureStore({
  reducer: {
    coins: coinsReducer,
    coinDetails: coinDetailsReducer,
    selectedCoins: selectedCoinsReducer,
  },
});

store.subscribe(() => {
  const selectedCoins =
    store.getState().selectedCoins.items;

  localStorage.setItem(
    "selectedCoins",
    JSON.stringify(selectedCoins),
  );
});

export type RootState =
  ReturnType<typeof store.getState>;

export type AppDispatch = typeof store.dispatch;