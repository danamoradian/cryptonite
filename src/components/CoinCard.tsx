import { useState } from "react";
import {
  useAppDispatch,
  useAppSelector,
} from "../app/hooks";
import {
  fetchCoinDetails,
} from "../features/coins/coinDetailsSlice";
import type { Coin } from "../features/coins/coinsSlice";
import {
  addCoin,
  removeCoin,
  replaceCoin,
} from "../features/selectedCoins/selectedCoinsSlice";

interface CoinCardProps {
  coin: Coin;
}

const DETAILS_CACHE_TIME = 2 * 60 * 1000;

function formatPrice(
  value: number,
  currency: "USD" | "EUR" | "ILS",
): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: value < 1 ? 6 : 2,
  }).format(value);
}

export default function CoinCard({
  coin,
}: CoinCardProps) {
  const dispatch = useAppDispatch();

  const [isInfoOpen, setIsInfoOpen] =
    useState(false);

  const [
    isLimitDialogOpen,
    setIsLimitDialogOpen,
  ] = useState(false);

  const selectedCoins = useAppSelector(
    (state) => state.selectedCoins.items,
  );

  const isSelected = selectedCoins.some(
    (selectedCoin) =>
      selectedCoin.id === coin.id,
  );

  const detailsEntry = useAppSelector(
    (state) =>
      state.coinDetails.byId[coin.id],
  );

  const prices = detailsEntry?.data ?? null;

  const detailsStatus =
    detailsEntry?.status ?? "idle";

  const detailsError =
    detailsEntry?.error ?? null;

  const isCacheFresh =
    prices !== null &&
    Date.now() - prices.fetchedAt <
      DETAILS_CACHE_TIME;

  function createSelectedCoin() {
    return {
      id: coin.id,
      symbol: coin.symbol,
      name: coin.name,
    };
  }

  function handleSelectionChange(
    checked: boolean,
  ): void {
    if (!checked) {
      dispatch(removeCoin(coin.id));
      return;
    }

    if (selectedCoins.length >= 5) {
      setIsLimitDialogOpen(true);
      return;
    }

    dispatch(addCoin(createSelectedCoin()));
  }

  function handleReplaceCoin(
    removeCoinId: string,
  ): void {
    dispatch(
      replaceCoin({
        removeCoinId,
        newCoin: createSelectedCoin(),
      }),
    );

    setIsLimitDialogOpen(false);
  }

  function handleMoreInfo(): void {
    const nextIsOpen = !isInfoOpen;

    setIsInfoOpen(nextIsOpen);

    if (
      nextIsOpen &&
      !isCacheFresh &&
      detailsStatus !== "loading"
    ) {
      void dispatch(
        fetchCoinDetails(coin.id),
      );
    }
  }

  return (
    <>
      <article className="coin-card">
        <div className="coin-card-header">
          <img
            className="coin-image"
            src={coin.image}
            alt={`${coin.name} icon`}
          />

          <div className="coin-details">
            <strong>
              {coin.symbol.toUpperCase()}
            </strong>

            <span>{coin.name}</span>
          </div>

          <label className="coin-switch">
            <input
              type="checkbox"
              checked={isSelected}
              aria-label={`Select ${coin.name}`}
              onChange={(event) => {
                handleSelectionChange(
                  event.target.checked,
                );
              }}
            />

            <span className="switch-slider" />
          </label>
        </div>

        <button
          className="info-button"
          type="button"
          aria-expanded={isInfoOpen}
          aria-controls={`coin-info-${coin.id}`}
          onClick={handleMoreInfo}
        >
          {isInfoOpen
            ? "Hide Info"
            : "More Info"}
        </button>

        {isInfoOpen && (
          <section
            id={`coin-info-${coin.id}`}
            className="coin-info-panel"
          >
            {detailsStatus === "loading" &&
              !prices && (
                <p className="coin-info-message">
                  Loading prices...
                </p>
              )}

            {detailsStatus === "failed" && (
              <p className="coin-info-error">
                Failed to load prices
                {detailsError
                  ? `: ${detailsError}`
                  : "."}
              </p>
            )}

            {prices && (
              <>
                {detailsStatus ===
                  "loading" && (
                  <p className="coin-info-refreshing">
                    Updating prices...
                  </p>
                )}

                <dl className="price-list">
                  <div className="price-row">
                    <dt>USD</dt>
                    <dd>
                      {formatPrice(
                        prices.usd,
                        "USD",
                      )}
                    </dd>
                  </div>

                  <div className="price-row">
                    <dt>EUR</dt>
                    <dd>
                      {formatPrice(
                        prices.eur,
                        "EUR",
                      )}
                    </dd>
                  </div>

                  <div className="price-row">
                    <dt>ILS</dt>
                    <dd>
                      {formatPrice(
                        prices.ils,
                        "ILS",
                      )}
                    </dd>
                  </div>
                </dl>
              </>
            )}
          </section>
        )}
      </article>

      {isLimitDialogOpen && (
        <div className="dialog-backdrop">
          <section
            className="selection-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby={`dialog-title-${coin.id}`}
          >
            <h2
              id={`dialog-title-${coin.id}`}
            >
              Maximum coins selected
            </h2>

            <p>
              You can select up to five
              cryptocurrencies.
            </p>

            <p>
              Choose one coin to remove in
              order to add{" "}
              <strong>{coin.name}</strong>.
            </p>

            <div className="dialog-coins-list">
              {selectedCoins.map(
                (selectedCoin) => (
                  <button
                    key={selectedCoin.id}
                    className="dialog-coin-button"
                    type="button"
                    onClick={() => {
                      handleReplaceCoin(
                        selectedCoin.id,
                      );
                    }}
                  >
                    <span>
                      <strong>
                        {selectedCoin.symbol.toUpperCase()}
                      </strong>

                      <small>
                        {selectedCoin.name}
                      </small>
                    </span>

                    <span
                      className="remove-icon"
                      aria-hidden="true"
                    >
                      ×
                    </span>
                  </button>
                ),
              )}
            </div>

            <p className="dialog-help-text">
              The new coin will be added
              immediately after your choice.
            </p>
          </section>
        </div>
      )}
    </>
  );
}