import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { db, auth } from '@services/firebase';
import { collection, query, getDocs, where, orderBy } from 'firebase/firestore';

export default function AppliedJobsScreen({ navigation }: any) {
  const [applications, setApplications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchApplications();
  }, []);

  const fetchApplications = async () => {
    try {
      const userId = auth.currentUser?.uid;
      if (!userId) return;

      const q = query(
        collection(db, 'applications'),
        where('userId', '==', userId)
      );
      const querySnapshot = await getDocs(q);
      const appsData = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setApplications(appsData);
    } catch (error) {
      console.error("Error fetching applications:", error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'text-orange-600 bg-orange-50';
      case 'shortlisted': return 'text-green-600 bg-green-50';
      case 'rejected': return 'text-red-600 bg-red-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  const renderAppItem = ({ item }: any) => (
    <TouchableOpacity 
      className="bg-white p-5 rounded-[24px] mb-4 border border-gray-100 shadow-sm"
      onPress={() => navigation.navigate('JobDetail', { jobId: item.jobId })}
    >
      <View className="flex-row justify-between items-start mb-2">
        <Text className="text-lg font-bold text-gray-900 flex-1 mr-2">{item.jobTitle}</Text>
        <View className={`px-3 py-1 rounded-full ${getStatusColor(item.status)}`}>
          <Text className="text-[10px] font-bold uppercase">{item.status}</Text>
        </View>
      </View>
      <Text className="text-primary font-semibold mb-3">{item.company}</Text>
      <View className="flex-row items-center">
        <Text className="text-gray-400 text-xs">Applied on {new Date(item.appliedAt?.toDate()).toLocaleDateString()}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View className="flex-1 bg-white">
      <StatusBar style="dark" />
      <View className="px-6 pt-12 pb-4">
        <Text className="text-3xl font-bold text-gray-900">Applied Jobs</Text>
        <Text className="text-gray-500 mt-1">Track your job application status</Text>
      </View>

      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#bc36ad" />
        </View>
      ) : (
        <FlatList
          data={applications}
          renderItem={renderAppItem}
          keyExtractor={item => item.id}
          contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 10, paddingBottom: 100 }}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View className="items-center justify-center mt-20">
              <Text className="text-4xl mb-4">📄</Text>
              <Text className="text-gray-900 font-bold text-lg">No Applications Yet</Text>
              <Text className="text-gray-500 text-center mt-2 px-10">
                You haven't applied to any jobs. Start exploring opportunities in the dashboard!
              </Text>
              <TouchableOpacity 
                onPress={() => navigation.navigate('JobsHome')}
                className="bg-primary px-8 py-3 rounded-full mt-6"
              >
                <Text className="text-white font-bold">Find Jobs</Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}
    </View>
  );
}
