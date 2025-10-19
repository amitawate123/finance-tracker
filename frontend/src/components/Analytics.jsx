import React from 'react';

export default function Analytics({ analytics }) {
  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold text-gray-900">Analytics</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-gray-200 rounded-2xl p-6">
          <h3 className="text-xl font-bold text-gray-900 mb-4">Monthly Summary</h3>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-gray-600">Total Expenses:</span>
              <span className="font-bold text-gray-900">₹{analytics?.total_amount?.toFixed(2) || '0.00'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Transaction Count:</span>
              <span className="font-bold text-gray-900">{analytics?.expense_count || 0}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Average per Transaction:</span>
              <span className="font-bold text-gray-900">₹{analytics?.expense_count ? (analytics.total_amount / analytics.expense_count).toFixed(2) : '0.00'}</span>
            </div>
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-2xl p-6">
          <h3 className="text-xl font-bold text-gray-900 mb-4">Category Breakdown</h3>
          {analytics?.category_breakdown && Object.keys(analytics.category_breakdown).length > 0 ? (
            <div className="space-y-3">
              {Object.entries(analytics.category_breakdown)
                .sort((a, b) => b[1] - a[1])
                .map(([category, amount]) => (
                  <div key={category} className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">{category}</span>
                      <span className="font-bold text-gray-900">₹{amount.toFixed(2)}</span>
                    </div>
                    <div className="bg-gray-200 rounded-full h-2">
                      <div className="bg-blue-500 h-2 rounded-full" style={{ width: `${(amount / analytics.total_amount) * 100}%` }}></div>
                    </div>
                  </div>
                ))}
            </div>
          ) : (
            <p className="text-gray-500">No data available</p>
          )}
        </div>
      </div>
    </div>
  );
}


