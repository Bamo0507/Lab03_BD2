use "sample_analytics"

// Ejercicio 1 - Exploración de Datos
db.accounts.find()
db.customers.find()
db.transactions.find()

// Ejercicio 2 - Análisis de Datos
// 2.1
db.customers.aggregate([
    {
        $lookup: {
            from: "transactions",
            localField: "accounts",
            foreignField: "account_id",
            as: "customersTransactions"
        }
    },
    {
        $unwind: "$customersTransactions"
    },
    {
        $unwind: "$customersTransactions.transactions"
    },
    {
        $set: { 
            totalTransaction: { $toDecimal: "$customersTransactions.transactions.total" }
        }
    },
    {
        $set: {
          ciudad: {
            $trim: {
              input: {
                $arrayElemAt: [
                  { $split: [
                      { $arrayElemAt: [{ $split: ["$address", "\n"] }, 1] },
                      ","
                    ]
                  },
                  0
                ]
              }
            }
          }
        }
    },
    {
        $group: { 
            _id: "$_id",
            nombreCompleto: { $first: "$name" },
            ciudad: { $first: "$ciudad" },
            transaccionesTotal: { $sum: 1 },
            montoPromedio: { $avg: "$totalTransaction" }
        }
    },
    {
        $sort: { transaccionesTotal: -1 }
    }
])

// 2.2
db.customers.aggregate([
    {
        $lookup: {
           from: "transactions",
           localField: "accounts",
           foreignField: "account_id",
           as: "customersTransactions"
         }
    },
    {
        $unwind: "$customersTransactions"
    },
    {
        $unwind: "$customersTransactions.transactions"
    },
    {
        $set: {
          transactionSign: {
            $multiply: [
              { $toDecimal: "$customersTransactions.transactions.total" },
              {
                $cond: [
                  { $eq: ["$customersTransactions.transactions.transaction_code", "sell"] },
                  1,
                  -1
                ]
              }
            ]
          }
        }
    },
    {
        $group: {
            _id: "$_id",
            name: { $first: "$name" },
            balanceTotal: { $sum: "$transactionSign" }
        }
    },
    {
        $set: {
          categoria: {
            $switch: {
              branches: [
                { case: { $gt: ["$balanceTotal", 20000] }, then: "Alto" },
                {
                  case: {
                    $and: [
                      { $gte: ["$balanceTotal", 5000] },
                      { $lte: ["$balanceTotal", 20000] }
                    ]
                  },
                  then: "Medio"
                }
              ],
              default: "Bajo"
            }
          }
        }
    },
    {
        $project: {
            _id: 0,
            name: 1,
            categoria: 1,
        }
    }
])

// 2.3
db.customers.aggregate([
    {
        $lookup: {
           from: "transactions",
           localField: "accounts",
           foreignField: "account_id",
           as: "customersTransactions"
         }
    },
    {
        $unwind: "$customersTransactions"
    },
    {
        $unwind: "$customersTransactions.transactions"
    },
    {
        $set: {
          ciudad: {
            $trim: {
              input: {
                $arrayElemAt: [
                  { $split: [
                      { $arrayElemAt: [{ $split: ["$address", "\n"] }, 1] },
                      ","
                    ]
                  },
                  0
                ]
              }
            }
          }
        }
    },
    {
        $set: {
          transactionSign: {
            $multiply: [
              { $toDecimal: "$customersTransactions.transactions.total" },
              {
                $cond: [
                  { $eq: ["$customersTransactions.transactions.transaction_code", "sell"] },
                  1,
                  -1
                ]
              }
            ]
          }
        }
    },
    {
        $group: {
            _id: "$_id",
            name: { $first: "$name" },
            ciudad: { $first: "$ciudad" },
            balanceTotal: { $sum: "$transactionSign" }
        }
    },
    {
        $sort: { ciudad: 1, balanceTotal: -1}
    },
    {
        $group: {
            _id: "$ciudad",
            name: { $first: "$name" },
            total: { $first: "$balanceTotal" }
        }
    },
    {
        $project: {
            _id: 0,
            name: 1,
            ciudad: "$_id",
            total: 1
        }
    }
])

// 2.4
db.customers.aggregate([
    {
        $lookup: {
           from: "transactions",
           localField: "accounts",
           foreignField: "account_id",
           as: "customersTransactions"
         }
    },
    {
        $unwind: "$customersTransactions"
    },
    {
        $unwind: "$customersTransactions.transactions"
    },
    {
        $match: {
            "customersTransactions.transactions.date": {
                $gte: {
                    $dateSubtract: { 
                        startDate: "$$NOW",
                        unit: "month",
                        amount: 6,
                    }
                }
            }
        }  
    },
    {
        $set: { 
            totalTransaction: { $toDecimal: "$customersTransactions.transactions.total" }
        }
    },
    {
        $sort: { totalTransaction: -1}
    },
    {
        "$limit": 10
    },
    {
        $project: {
            _id: 0,
            username: 1,
            name: 1,
            totalTransaction: 1
        }
    },
])

// 2.5
db.customers.aggregate([
  {
    $lookup: {
      from: "transactions",
      localField: "accounts",
      foreignField: "account_id",
      as: "customersTransactions"
    }
  },
  { 
      $unwind: "$customersTransactions" 
  },
  { 
      $unwind: "$customersTransactions.transactions" 
  },
  {
    $set: {
      totalTransaction: { $toDecimal: "$customersTransactions.transactions.total" },
      date: "$customersTransactions.transactions.date"
    }
  },
  {
    $group: {
      _id: "$_id",
      name: { $first: "$name" },
      totalTransactions: { $sum: 1 },

      oldestTotal: {
        $bottom: {
          sortBy: { date: 1 },
          output: "$totalTransaction"
        }
      },

      newestTotal: {
        $top: {
          sortBy: { date: 1 },
          output: "$totalTransaction"
        }
      }
    }
  },
  { $match: { totalTransactions: { $gte: 2 } } },
  {
    $set: {
      variacionPorcentual: {
        $multiply: [
          {
            $divide: [
              { $subtract: ["$newestTotal", "$oldestTotal"] },
              "$oldestTotal"
            ]
          },
          100
        ]
      }
    }
  },
  { 
      $project: { 
          _id: 0, name: 1, variacionPorcentual: 1
      } 
  },
]);

// 2.6
db.transactions.aggregate([
  { $unwind: "$transactions" },
  {
    $group: {
      _id: {
        mes: { $month: "$transactions.date" },
        tipo: "$transactions.transaction_code"
      },
      total: { $sum: { $toDecimal: "$transactions.total" } },
      promedio: { $avg: { $toDecimal: "$transactions.total" } },
    }
  },
]);

// 2.7
db.customers.aggregate([
  {
    $lookup: {
      from: "transactions",
      localField: "accounts",
      foreignField: "account_id",
      as: "customersTransactions"
    }
  },
  {
      $match: {
          customersTransactions: { $eq: [] }
      }
  },
  {
    $project: {
      _id: 1,
      username: 1,
      name: 1,
      email: 1,
      accounts: 1
    }
  },
  {
    $out: "inactive_customers"
  }
])

// 2.8
db.accounts.aggregate([
    {
        $set: {
            productsSorted: {
                $sortArray: { 
                    input: "$products",
                    sortBy: 1
                }   
            }
        }
    },
    {
        $set: {
          tipo: {
            $reduce: {
              input: "$productsSorted",
              initialValue: "",
              in: {
                $cond: [
                  { $eq: ["$$value", ""] },
                  "$$this",
                  { $concat: ["$$value", " | ", "$$this"] }
                ]
              }
            }
          }
        }
    },
    {
        $lookup: {
          from: "transactions",
          localField: "account_id",
          foreignField: "account_id",
          as: "accountTransactions"
        }
    },
    { $unwind: { path: "$accountTransactions", preserveNullAndEmptyArrays: true } },
    { $unwind: { path: "$accountTransactions.transactions", preserveNullAndEmptyArrays: true } },
    {
      $set: {
          signedTotal: {
            $cond: [
              { $ifNull: ["$accountTransactions.transactions", false] },
              {
                $multiply: [
                  { $toDecimal: "$accountTransactions.transactions.total" },
                  {
                    $cond: [
                      { $eq: ["$accountTransactions.transactions.transaction_code", "sell"] },
                      1,
                      -1
                    ]
                  }
                ]
              },
              0
            ]
          }
        }
   },
   {
       $group: { 
           _id: "$account_id",
           tipo: { $first: "$tipo" },
           balanceCuenta: { $sum: "$signedTotal" }
       }
   },
   {
       $group: {
           _id: "$tipo",
           totalCuentas: { $sum: 1 },
           balancePromedio: { $avg: "$balanceCuenta" }
       }
   },
   {
       $merge: {
           into: "account_summaries",
           on: "_id",
           whenMatched: "replace",
           whenNotMatched: "insert"
       }
   }
])

db.account_summaries.find()

// 2.9
db.customers.aggregate([
    {
        $lookup: {
           from: "transactions",
           localField: "accounts",
           foreignField: "account_id",
           as: "customersTransactions"
         }
    },
    {
        $unwind: "$customersTransactions"
    },
    {
        $unwind: "$customersTransactions.transactions"
    },
    {
        $set: {
          transactionSign: {
            $multiply: [
              { $toDecimal: "$customersTransactions.transactions.total" },
              {
                $cond: [
                  { $eq: ["$customersTransactions.transactions.transaction_code", "sell"] },
                  1,
                  -1
                ]
              }
            ]
          }
        }
    },
    {
        $group: {
            _id: "$_id",
            name: { $first: "$name" },
            email: { $first: "$email" },
            total_balance: { $sum: "$transactionSign" },
            total_transacciones: { $sum: 1 }
        }
    },
    {
        $match: {
            total_balance: {
                "$gt": 30000
            },
            total_transacciones: {
                "$gt": 5
            }
        }
    },
    {
         $project: {
          _id: 0,
          name: 1,
          email: 1,
          total_balance: 1,
          total_transacciones: 1
        }
    },
    {
        $out: "high_value_customers"
      }
])

db.high_value_customers.find()

// 2.10
db.customers.aggregate([
  {
    $lookup: {
      from: "transactions",
      localField: "accounts",
      foreignField: "account_id",
      as: "customersTransactions"
    }
  },
  { 
      $unwind: { path: "$customersTransactions", preserveNullAndEmptyArrays: true }
  },
  { 
      $unwind: { path: "$customersTransactions.transactions", preserveNullAndEmptyArrays: true }
  },
  {
    $match: {
      $or: [
        { customersTransactions: null },
        {
          "customersTransactions.transactions.date": {
            $gte: {
              $dateSubtract: {
                startDate: "$$NOW",
                unit: "year",
                amount: 1
              }
            }
          }
        }
      ]
    }
  },
  {
    $group: {
      _id: "$_id",
      nombreCompleto: { $first: "$name" },
      totalTransacciones: {
        $sum: {
          $cond: [
            { $ifNull: ["$customersTransactions.transactions", false] },
            1,
            0
          ]
        }
      }
    }
  },
  {
    $set: {
      promedioMensual: {
        $round: [{ $divide: ["$totalTransacciones", 12] }, 1]
      }
    }
  },
  {
    $set: {
      categoria: {
        $switch: {
          branches: [
            {
              case: {
                $and: [
                  { $gte: ["$promedioMensual", 2] },
                  { $lte: ["$promedioMensual", 5] }
                ]
              }, then: "regular"
            },
            { case: { $gt: ["$promedioMensual", 5] }, then: "frequent" }
          ],
          default: "infrequent"
        }
      }
    }
  },
  {
    $project: {
      _id: 0,
      nombreCompleto: 1,
      promedioMensual: 1,
      categoria: 1
    }
  },
]);
