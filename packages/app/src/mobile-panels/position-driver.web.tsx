import { useState } from "react";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { mobileBridge } from "../utils/ios-bridge";
import { getMobilePanelFrame } from "./model";
import {
  createPanelPositionSink,
  PANEL_SLIDE_BEZIER,
  PANEL_SLIDE_DURATION_MS,
  type PanelPosition,
  type PanelProjection,
} from "./position";
import { useMirroredSharedValue } from "./use-mirrored-shared-value";

export interface PanelPositionDriver {
  apply: (position: PanelPosition) => void;
  value: SharedValue<number>;
}

export function usePanelPositionDriver(
  initialPosition: number,
  onArrive: (seq: number) => void,
): PanelPositionDriver {
  const value = useSharedValue(initialPosition);
  const [driver] = useState<PanelPositionDriver>(() => ({
    value,
    apply: createPanelPositionSink(
      {
        set: (position) => {
          value.value = position;
        },
        slide: (to, onFinished) => {
          value.value = withTiming(
            to,
            {
              duration: PANEL_SLIDE_DURATION_MS,
              easing: Easing.bezier(...PANEL_SLIDE_BEZIER),
            },
            (finished) => {
              "worklet";
              if (finished) scheduleOnRN(onFinished);
            },
          );
        },
      },
      onArrive,
      initialPosition,
    ),
  }));
  return driver;
}

/** The only views that may take `usePanelMotionStyles`. */
export const PanelMotionView = Animated.View;

export function usePanelMotionStyles(
  { value }: PanelPositionDriver,
  { isLeft, width, docked }: PanelProjection,
) {
  const dockedShared = useMirroredSharedValue(docked);
  const widthShared = useMirroredSharedValue(width);

  const panel = useAnimatedStyle(() => {
    if (dockedShared.value) return { transform: [{ translateX: 0 }] };
    const frame = getMobilePanelFrame(value.value, widthShared.value);
    return {
      transform: [{ translateX: isLeft ? frame.leftTranslateX : frame.rightTranslateX }],
    };
  }, [dockedShared, isLeft, value, widthShared]);

  const backdrop = useAnimatedStyle(() => {
    if (dockedShared.value) return { opacity: 0 };
    const frame = getMobilePanelFrame(value.value, widthShared.value);
    return { opacity: isLeft ? frame.leftBackdropOpacity : frame.rightBackdropOpacity };
  }, [dockedShared, isLeft, value, widthShared]);

  // Keep the mobile project list measured between swipes so the first touch move
  // doesn't have to lay out every row. Visibility also excludes hidden controls from focus.
  const retainLayout = isLeft && Boolean(mobileBridge);
  const overlay = useAnimatedStyle(() => {
    const isVisible = dockedShared.value || (isLeft ? value.value < 0 : value.value > 0);
    if (retainLayout) {
      return { display: "flex" as const, visibility: isVisible ? "visible" : "hidden" };
    }
    return { display: isVisible ? ("flex" as const) : ("none" as const) };
  }, [dockedShared, isLeft, retainLayout, value]);

  return { panel, backdrop, overlay, dockedShared };
}
