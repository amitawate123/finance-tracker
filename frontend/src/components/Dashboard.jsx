import React from 'react';
import { categoryColors } from '../constants/categories';

export default function Dashboard({ analytics, budget, expenses, onAddExpense }) {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-bold text-gray-900">Dashboard</h2>
        <button
          onClick={onAddExpense}
          className="bg-gradient-to-r from-gray-800 to-black text-white px-6 py-3 rounded-full font-semibold hover:scale-105 transition"
        >
          + Add Expense
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white border border-gray-200 rounded-2xl p-6">
          <div className="text-sm text-gray-600 mb-2">Total Spent This Month</div>
          <div className="text-3xl font-bold text-gray-900">₹{analytics?.total_amount?.toFixed(2) || '0.00'}</div>
          <div className="text-sm text-gray-500 mt-1">{analytics?.expense_count || 0} transactions</div>
        </div>

        <div className="bg-white border border-gray-200 rounded-2xl p-6">
          <div className="text-sm text-gray-600 mb-2">Budget Status</div>
          {budget?.budget ? (
            <>
              <div className="text-3xl font-bold text-gray-900">₹{budget.remaining?.toFixed(2)}</div>
              <div className="text-sm text-gray-500 mt-1">Remaining of ₹{budget.budget.monthly_limit}</div>
              <div className="mt-3 bg-gray-200 rounded-full h-2">
                <div className={`h-2 rounded-full ${budget.status === 'exceeded' ? 'bg-red-500' : 'bg-green-500'}`} style={{ width: `${Math.min(budget.percentage, 100)}%` }}></div>
              </div>
            </>
          ) : (
            <div className="text-sm text-gray-500">No budget set</div>
          )}
        </div>

        <div className="bg-white border border-gray-200 rounded-2xl p-6">
          <div className="text-sm text-gray-600 mb-2">Top Category</div>
          {analytics?.category_breakdown && Object.keys(analytics.category_breakdown).length > 0 ? (
            <>
              <div className="text-3xl font-bold text-gray-900">
                {Object.entries(analytics.category_breakdown).sort((a, b) => b[1] - a[1])[0][0]}
              </div>
              <div className="text-sm text-gray-500 mt-1">
                ₹{Object.entries(analytics.category_breakdown).sort((a, b) => b[1] - a[1])[0][1].toFixed(2)}
              </div>
            </>
          ) : (
            <div className="text-sm text-gray-500">No expenses yet</div>
          )}
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-2xl p-6">
        <h3 className="text-xl font-bold text-gray-900 mb-4">Recent Expenses</h3>
        {expenses.slice(0, 5).length > 0 ? (
          <div className="space-y-3">
            {expenses.slice(0, 5).map((expense) => (
              <div key={expense.expense_id} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${categoryColors[expense.category]}`}>
                    {expense.category}
                  </span>
                  <span className="text-gray-900">{expense.description}</span>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-sm text-gray-500">{expense.date}</span>
                  <span className="text-lg font-bold text-gray-900">₹{expense.amount.toFixed(2)}</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-500 text-center py-8">No expenses yet. Add your first expense!</p>
        )}
      </div>
    </div>
  );
}


