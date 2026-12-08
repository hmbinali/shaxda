// The header height comes from the navigator the screen is in. This file
// holds only the context, so a screen test does not load the navigator.
import { HeaderHeightContext } from "expo-router/build/react-navigation/elements/Header/HeaderHeightContext";
import { use, useRef, useState, type ReactNode } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type HostInstance,
  type LayoutChangeEvent,
} from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";
import { colors, palette } from "@/theme/colors";
import { radii, spacing } from "@/theme/layout";

/** Two capture trays, each with its gap to the board. */
const TRAYS = 2 * (16 + 4);
const MAX_BOARD = 580;
const CONTROLS_MIN = 44;

/**
 * The page every game uses. Nothing scrolls: the two seats hug the board,
 * the board takes the height that is left, and the controls stay above the
 * home indicator.
 */
export function GameStage({
  above,
  top,
  board,
  bottom,
  controls,
  menu,
  onDismissMenu,
  sheet,
  guard,
}: {
  /** Short notices above the far seat. */
  above?: ReactNode;
  top: ReactNode;
  board: (size: number) => ReactNode;
  bottom: ReactNode;
  controls?: ReactNode;
  /** Opens above the controls, over the page. */
  menu?: ReactNode;
  onDismissMenu?: () => void;
  /** Sits on the bottom edge, over the controls. */
  sheet?: ReactNode;
  /** A component with no view of its own, such as the leave guard. */
  guard?: ReactNode;
}) {
  const header = use(HeaderHeightContext) ?? 0;
  const inset = use(SafeAreaInsetsContext)?.bottom ?? 0;
  const window = useWindowDimensions();
  const page = useRef<HostInstance>(null);
  // iOS draws the header over the page. Android starts the page under it.
  const [pageTop, setPageTop] = useState(Platform.OS === "ios" ? 0 : header);
  const [area, setArea] = useState<{ width: number; height: number }>();
  const [seats, setSeats] = useState({ top: 0, bottom: 0 });
  const paddingTop = Math.max(0, header - pageTop) + spacing[8];
  const paddingBottom = inset + spacing[8];
  const size = Math.floor(
    area
      ? Math.max(
          120,
          Math.min(
            area.width,
            area.height - seats.top - seats.bottom - TRAYS,
            MAX_BOARD,
          ),
        )
      : Math.min(window.width - 32, window.height * 0.55, MAX_BOARD),
  );

  function measureSeat(seat: "top" | "bottom", event: LayoutChangeEvent) {
    const height = event.nativeEvent.layout.height;
    setSeats((previous) =>
      previous[seat] === height ? previous : { ...previous, [seat]: height },
    );
  }

  return (
    <View
      ref={page}
      testID="game-stage"
      style={[styles.page, { paddingTop, paddingBottom }]}
      onLayout={() =>
        page.current?.measureInWindow((_x, y) => {
          if (Number.isFinite(y)) setPageTop(y);
        })
      }
    >
      {guard}
      <View
        testID="game-area"
        style={styles.area}
        onLayout={(event) => {
          const { width, height } = event.nativeEvent.layout;
          setArea((previous) =>
            previous?.width === width && previous.height === height
              ? previous
              : { width, height },
          );
        }}
      >
        <View style={{ width: size }}>
          <View
            testID="game-seat-top"
            onLayout={(event) => measureSeat("top", event)}
          >
            {above}
            {top}
          </View>
          {board(size)}
          <View
            testID="game-seat-bottom"
            onLayout={(event) => measureSeat("bottom", event)}
          >
            {bottom}
          </View>
        </View>
      </View>
      {/* The open menu takes the place of the controls, so they are not
          drawn under it. A screen reader still reaches the menu button. */}
      <View
        testID="game-controls"
        style={[styles.controls, !!menu && styles.covered]}
      >
        {controls}
      </View>
      {menu && (
        <>
          <Pressable
            testID="game-menu-backdrop"
            accessible={false}
            style={styles.backdrop}
            onPress={onDismissMenu}
          />
          <View
            testID="game-menu"
            style={[
              styles.menu,
              // The menu opens over the buttons that opened it. They do
              // nothing while it is open, and the near seat stays in view.
              { bottom: paddingBottom },
            ]}
          >
            {menu}
          </View>
        </>
      )}
      {sheet && (
        <View
          style={[styles.sheet, { paddingBottom }]}
          pointerEvents="box-none"
        >
          {sheet}
        </View>
      )}
    </View>
  );
}

/** A raised card for the stage's menu and sheet. */
export function StageCard({
  children,
  testID,
  onLayout,
  width,
  dense = false,
  onClose,
  closeLabel,
}: {
  children: ReactNode;
  testID?: string;
  onLayout?: (event: LayoutChangeEvent) => void;
  /** A menu with wrapping content needs a width of its own. */
  width?: number;
  /** Less padding, for a short menu that opens beside the near seat. */
  dense?: boolean;
  /** Adds a close button in the top corner. */
  onClose?: () => void;
  closeLabel?: string;
}) {
  return (
    <View
      testID={testID}
      onLayout={onLayout}
      style={[
        styles.card,
        dense && styles.dense,
        width !== undefined && { width, maxWidth: "100%" },
      ]}
    >
      {onClose && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={closeLabel}
          hitSlop={8}
          style={styles.close}
          onPress={onClose}
        >
          <Text style={styles.closeGlyph}>×</Text>
        </Pressable>
      )}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: spacing[12],
    gap: spacing[8],
    borderRadius: radii.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.umber,
    backgroundColor: colors.surface,
    shadowColor: palette.walnut,
    shadowOpacity: 0.18,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  dense: { padding: spacing[8] },
  close: {
    position: "absolute",
    top: spacing[4],
    right: spacing[4],
    zIndex: 1,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: palette.cream,
  },
  closeGlyph: { fontSize: 22, lineHeight: 24, color: colors.text },
  page: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing[16],
  },
  area: {
    flex: 1,
    width: "100%",
    maxWidth: MAX_BOARD,
    alignSelf: "center",
    alignItems: "center",
    justifyContent: "center",
  },
  controls: {
    width: "100%",
    maxWidth: MAX_BOARD,
    alignSelf: "center",
    minHeight: CONTROLS_MIN,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[8],
    paddingTop: spacing[8],
  },
  covered: { opacity: 0 },
  // The board lifts itself with zIndex 1, and layout-only parents are
  // flattened, so everything drawn over the page needs a higher zIndex.
  backdrop: { ...StyleSheet.absoluteFill, zIndex: 2 },
  menu: {
    position: "absolute",
    left: spacing[16],
    right: spacing[16],
    alignItems: "flex-end",
    zIndex: 3,
  },
  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: spacing[12],
    zIndex: 3,
  },
});
