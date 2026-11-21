"use client";

import type { LifeMapZone } from "../../lib/life-map/life-map-types";
import LifeMapCard from "./life-map/LifeMapCard";

type FMLifeMapCardProps = {
  onPrimaryCta?: () => void;
  zones: LifeMapZone[];
};

export default function FMLifeMapCard({ onPrimaryCta, zones }: FMLifeMapCardProps) {
  return (
    <div id="life-map">
      <LifeMapCard onPrimaryCta={onPrimaryCta} zones={zones} />
    </div>
  );
}
