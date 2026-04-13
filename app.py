from flask import Flask, request, jsonify
from flask_cors import CORS
import sqlite3
import os

app = Flask(__name__)
CORS(app)

DATABASE = 'database.db'

def get_db_connection():
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db_connection()
    conn.execute('''
        CREATE TABLE IF NOT EXISTS products (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            quantity INTEGER NOT NULL,
            price REAL NOT NULL
        )
    ''')
    conn.commit()
    conn.close()

# Initialize the database on startup
init_db()

@app.route('/get-products', methods=['GET'])
def get_products():
    try:
        conn = get_db_connection()
        products = conn.execute('SELECT * FROM products').fetchall()
        conn.close()
        return jsonify([dict(ix) for ix in products]), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/add-product', methods=['POST'])
def add_product():
    try:
        data = request.get_json()
        name = data.get('name')
        quantity = data.get('quantity')
        price = data.get('price')

        if not name or quantity is None or price is None:
            return jsonify({'error': 'Missing required fields'}), 400

        conn = get_db_connection()
        conn.execute('INSERT INTO products (name, quantity, price) VALUES (?, ?, ?)',
                     (name, int(quantity), float(price)))
        conn.commit()
        conn.close()
        return jsonify({'message': 'Product added successfully'}), 201
    except ValueError:
        return jsonify({'error': 'Invalid data type for quantity or price'}), 400
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/update-product/<int:id>', methods=['PUT'])
def update_product(id):
    try:
        data = request.get_json()
        quantity = data.get('quantity')
        
        if quantity is None:
            return jsonify({'error': 'Missing quantity field'}), 400
            
        conn = get_db_connection()
        conn.execute('UPDATE products SET quantity = ? WHERE id = ?', (int(quantity), id))
        conn.commit()
        conn.close()
        return jsonify({'message': 'Product updated successfully'}), 200
    except ValueError:
        return jsonify({'error': 'Invalid data type for quantity'}), 400
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/delete-product/<int:id>', methods=['DELETE'])
def delete_product(id):
    try:
        conn = get_db_connection()
        conn.execute('DELETE FROM products WHERE id = ?', (id,))
        conn.commit()
        conn.close()
        return jsonify({'message': 'Product deleted successfully'}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True, port=5000)
