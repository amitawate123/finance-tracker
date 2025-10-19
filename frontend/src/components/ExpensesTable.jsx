import React from 'react';
import { categoryColors } from '../constants/categories';

export default function ExpensesTable({ expenses, onExport, onAddExpense, onEditExpense, onDeleteExpense }) {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-bold text-gray-900">All Expenses</h2>
        <div className="flex gap-3">
          <button onClick={onExport} className="px-6 py-3 rounded-full bg-gray-100 text-gray-700 hover:bg-gray-200 transition font-medium">Export CSV</button>
          <button onClick={onAddExpense} className="bg-gradient-to-r from-gray-800 to-black text-white px-6 py-3 rounded-full font-semibold hover:scale-105 transition">+ Add Expense</button>
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
        {expenses.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Date</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Category</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Description</th>
                  <th className="px-6 py-4 text-right text-sm font-semibold text-gray-900">Amount</th>
                  <th className="px-6 py-4 text-right text-sm font-semibold text-gray-900">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {expenses.map((expense) => (
                  <tr key={expense.expense_id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 text-sm text-gray-900">{expense.date}</td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${categoryColors[expense.category]}`}>{expense.category}</span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">{expense.description}</td>
                    <td className="px-6 py-4 text-sm font-bold text-gray-900 text-right">₹{expense.amount.toFixed(2)}</td>
                    <td className="px-6 py-4 text-right">
                      <button onClick={() => onEditExpense(expense)} className="text-blue-600 hover:text-blue-800 font-medium mr-3">Edit</button>
                      <button onClick={() => onDeleteExpense(expense.expense_id)} className="text-red-600 hover:text-red-800 font-medium">Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-gray-500 text-center py-12">No expenses yet. Add your first expense!</p>
        )}
      </div>
    </div>
  );
}


