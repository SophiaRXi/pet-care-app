import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors, Fonts } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useThemePreference } from '@/context/ThemeContext';
import { useColorScheme } from '@/hooks/use-color-scheme';

type AppHeaderProps = {
  title?: string;
  subtitle?: string;
  showBrand?: boolean;
};

export function AppHeader({
  title = 'Haven',
  subtitle,
  showBrand = true,
}: AppHeaderProps) {
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme() ?? 'light';
  const colors = Colors[colorScheme];
  const { toggleColorScheme } = useThemePreference();
  const { user, signOut } = useAuth();

  const initials = user?.email ? user.email.slice(0, 2).toUpperCase() : '?';

  return (
    <View
      style={[
        styles.wrap,
        {
          paddingTop: Math.max(insets.top, 16),
          borderBottomColor: colors.cardBorder,
          backgroundColor: colors.background,
        },
      ]}>
      <View style={styles.row}>
        <View style={styles.brandBlock}>
          {showBrand ? (
            <ThemedText style={[styles.brand, { color: colors.tint, fontFamily: Fonts?.rounded }]}>
              {title}
            </ThemedText>
          ) : (
            <ThemedText type="subtitle">{title}</ThemedText>
          )}
          {subtitle ? (
            <ThemedText style={[styles.subtitle, { color: colors.textSecondary }]}>
              {subtitle}
            </ThemedText>
          ) : null}
        </View>

        <View style={styles.actions}>
          <Pressable
            accessibilityLabel={
              colorScheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
            }
            onPress={toggleColorScheme}
            style={[
              styles.iconBtn,
              {
                backgroundColor: colors.card,
                borderColor: colors.cardBorder,
              },
            ]}>
            <IconSymbol
              name={colorScheme === 'dark' ? 'sun.max.fill' : 'moon.fill'}
              size={18}
              color={colors.text}
            />
          </Pressable>

          <View
            style={[
              styles.accountCluster,
              {
                backgroundColor: colors.card,
                borderColor: colors.cardBorder,
              },
            ]}>
            <View style={[styles.avatar, { backgroundColor: colors.tintSoft }]}>
              <ThemedText style={[styles.avatarText, { color: colors.tint }]}>
                {user ? initials : 'G'}
              </ThemedText>
            </View>
            <Pressable
              onPress={() => (user ? void signOut() : router.push('/sign-in'))}
              style={[
                styles.logoutBtn,
                {
                  backgroundColor:
                    colorScheme === 'dark' ? 'rgba(255,255,255,0.06)' : colors.overlay,
                },
              ]}>
              <ThemedText
                type="defaultSemiBold"
                style={[styles.logoutText, { color: colors.text }]}>
                {user ? 'Logout' : 'Sign in'}
              </ThemedText>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  brandBlock: {
    flex: 1,
    minWidth: 0,
  },
  brand: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.6,
  },
  subtitle: {
    marginTop: 2,
    fontSize: 13,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  accountCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 6,
    paddingRight: 6,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 12,
    fontWeight: '700',
  },
  logoutBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  logoutText: {
    fontSize: 13,
  },
});
