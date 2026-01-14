// components/game/LeaderboardModal.tsx

import React, { useEffect, useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { LeaderboardEntry, leaderboardService } from '../../services/leaderboardService';

interface LeaderboardModalProps {
  visible: boolean;
  challengeId: string;
  userRank?: number;
  onClose: () => void;
}

export function LeaderboardModal({
  visible,
  challengeId,
  userRank,
  onClose,
}: LeaderboardModalProps) {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (visible) {
      loadLeaderboard();
    }
  }, [visible, challengeId]);

  const loadLeaderboard = async () => {
    setIsLoading(true);
    const topPlayers = await leaderboardService.getTopPlayers(challengeId, 100);
    setEntries(topPlayers);
    setIsLoading(false);
  };

  const getRankColor = (rank: number): string => {
    if (rank === 1) return '#FFD700'; // Gold
    if (rank === 2) return '#C0C0C0'; // Silver
    if (rank === 3) return '#CD7F32'; // Bronze
    if (rank <= 10) return '#8B5CF6'; // Purple
    if (rank <= 100) return '#3B82F6'; // Blue
    return '#9CA3AF'; // Gray
  };

  const getRankIcon = (rank: number): string => {
    if (rank === 1) return '🥇';
    if (rank === 2) return '🥈';
    if (rank === 3) return '🥉';
    return '';
  };

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.overlay}>
        <View style={styles.modal}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>🌍 Global Leaderboard</Text>
            <Text style={styles.subtitle}>Top 100 Players</Text>
          </View>

          {/* Your Rank */}
          {userRank && (
            <View style={styles.userRankContainer}>
              <Text style={styles.userRankLabel}>Your Rank</Text>
              <Text style={[styles.userRankValue, { color: getRankColor(userRank) }]}>
                #{userRank}
              </Text>
            </View>
          )}

          {/* Leaderboard List */}
          <ScrollView style={styles.listContainer} showsVerticalScrollIndicator={false}>
            {isLoading ? (
              <Text style={styles.loadingText}>Loading rankings...</Text>
            ) : entries.length === 0 ? (
              <Text style={styles.emptyText}>No rankings yet. Be the first!</Text>
            ) : (
              entries.map((entry, index) => (
                <View
                  key={entry.userId}
                  style={[
                    styles.entryRow,
                    entry.rank === userRank && styles.userEntryRow,
                  ]}
                >
                  {/* Rank */}
                  <View style={styles.rankColumn}>
                    <Text style={styles.rankIcon}>{getRankIcon(entry.rank)}</Text>
                    <Text
                      style={[
                        styles.rankText,
                        { color: getRankColor(entry.rank) }
                      ]}
                    >
                      #{entry.rank}
                    </Text>
                  </View>

                  {/* Username */}
                  <View style={styles.nameColumn}>
                    <Text
                      style={[
                        styles.nameText,
                        entry.rank === userRank && styles.userNameText,
                      ]}
                      numberOfLines={1}
                    >
                      {entry.userName}
                      {entry.rank === userRank && ' (You)'}
                    </Text>
                  </View>

                  {/* Stats */}
                  <View style={styles.statsColumn}>
                    <Text style={styles.scoreText}>{entry.score} pts</Text>
                    <Text style={styles.timeText}>{formatTime(entry.time)}</Text>
                  </View>
                </View>
              ))
            )}
          </ScrollView>

          {/* Close Button */}
          <TouchableOpacity style={styles.closeButton} onPress={onClose} activeOpacity={0.8}>
            <Text style={styles.closeButtonText}>CLOSE</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    justifyContent: 'flex-end',
  },
  modal: {
    backgroundColor: '#1E1E1E',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 24,
    paddingBottom: 40,
    maxHeight: '80%',
    borderTopWidth: 3,
    borderColor: 'rgba(59, 130, 246, 0.5)',
  },
  header: {
    paddingHorizontal: 24,
    marginBottom: 20,
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: '900',
    color: '#F5F5F5',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#9CA3AF',
  },
  userRankContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(59, 130, 246, 0.2)',
    marginHorizontal: 24,
    marginBottom: 16,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.3)',
  },
  userRankLabel: {
    fontSize: 14,
    color: '#9CA3AF',
    fontWeight: '600',
  },
  userRankValue: {
    fontSize: 24,
    fontWeight: '900',
  },
  listContainer: {
    flex: 1,
    paddingHorizontal: 24,
  },
  loadingText: {
    textAlign: 'center',
    color: '#9CA3AF',
    fontSize: 16,
    paddingVertical: 40,
  },
  emptyText: {
    textAlign: 'center',
    color: '#9CA3AF',
    fontSize: 16,
    paddingVertical: 40,
  },
  entryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(31, 41, 55, 0.5)',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginBottom: 8,
  },
  userEntryRow: {
    backgroundColor: 'rgba(59, 130, 246, 0.2)',
    borderWidth: 2,
    borderColor: 'rgba(59, 130, 246, 0.5)',
  },
  rankColumn: {
    flexDirection: 'row',
    alignItems: 'center',
    width: 70,
  },
  rankIcon: {
    fontSize: 20,
    marginRight: 4,
  },
  rankText: {
    fontSize: 16,
    fontWeight: '700',
  },
  nameColumn: {
    flex: 1,
    marginRight: 12,
  },
  nameText: {
    fontSize: 15,
    color: '#F5F5F5',
    fontWeight: '600',
  },
  userNameText: {
    color: '#3B82F6',
    fontWeight: '700',
  },
  statsColumn: {
    alignItems: 'flex-end',
  },
  scoreText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FBBF24',
    marginBottom: 2,
  },
  timeText: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  closeButton: {
    marginHorizontal: 24,
    marginTop: 16,
    backgroundColor: '#3B82F6',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1E1E1E',
    letterSpacing: 1,
  },
});