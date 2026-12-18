import type { MouseEvent } from "react";
import { Link, type LinkProps } from "react-router-dom";
import { useIsPrerenderedMatch } from "@/hooks/usePrerenderedMatches";
import {
  predictionDetailPath,
  savePredictionSnapshot,
  type Prediction,
} from "@/lib/prediction";

interface PredictionDetailLinkProps extends Omit<LinkProps, "to" | "state"> {
  prediction: Prediction;
}

/** Link only to a match HTML file emitted by the current production build. */
export function PredictionDetailLink({
  prediction,
  onClick,
  ...props
}: PredictionDetailLinkProps) {
  const available = useIsPrerenderedMatch(prediction.id);
  if (!available) return null;

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    savePredictionSnapshot(prediction);
    onClick?.(event);
  };

  return (
    <Link
      {...props}
      to={predictionDetailPath(prediction)}
      state={{ prediction }}
      onClick={handleClick}
    />
  );
}
