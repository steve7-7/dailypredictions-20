import type { MouseEvent } from "react";
import { Link, type LinkProps } from "react-router-dom";
import { useIsPrerenderedMatch } from "@/hooks/usePrerenderedMatches";
import { isMatchDetailPrediction } from "@/lib/predictionEligibility";
import {
  predictionDetailPath,
  predictionLiveDetailPath,
  savePredictionSnapshot,
  type Prediction,
} from "@/lib/prediction";

interface PredictionDetailLinkProps extends Omit<LinkProps, "to" | "state"> {
  prediction: Prediction;
}

/**
 * Every valid card links to its own match route. Generated matches keep their
 * clean static URL; newer live cards carry a league query for cold verification
 * and save the actual clicked record for immediate client-side rendering.
 */
export function PredictionDetailLink({
  prediction,
  onClick,
  ...props
}: PredictionDetailLinkProps) {
  const available = useIsPrerenderedMatch(prediction.id);
  if (!isMatchDetailPrediction(prediction)) return null;

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    savePredictionSnapshot(prediction);
    onClick?.(event);
  };

  return (
    <Link
      {...props}
      to={
        available
          ? predictionDetailPath(prediction)
          : predictionLiveDetailPath(prediction)
      }
      state={{ prediction }}
      onClick={handleClick}
    />
  );
}
